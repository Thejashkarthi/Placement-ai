from llm_client import call_llm
from models.ai_models import VideoScript, VideoSlide
import os, subprocess
from gtts import gTTS
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor

def generate_intro_video(
    company_name: str,
    role_title: str,
    jd_text: str,
    research_json: str,
    output_path: str
) -> str:
    """
    Generates the interactive PPT session script. 
    Returns the JSON representation of the script instead of generating a video, 
    so the frontend can render it as a rich interactive slide deck.
    """
    script = _generate_script(company_name, role_title, jd_text, research_json)
    
    # Return JSON string of the script to be saved into the database natively
    # This solves the libreoffice/ffmpeg dependency and provides a slicker frontend experience
    import json
    return script.model_dump_json()

def _generate_script(company_name, role_title, jd_text, research_json) -> VideoScript:
    prompt = f"""Create a 5-slide intro video script for a campus placement drive.

COMPANY: {company_name}
ROLE: {role_title}
JD: {jd_text[:500]}
RESEARCH FINDINGS (Hiring Style & Rounds): 
{research_json}

Slides:
1. Welcome + Company Intro (Use the company overview from research)
2. About the Role & Key Skills (Highlight the skills from research)
3. The Hiring Process (Detail the recommended rounds & duration)
4. What we test in each round (Brief overview of what each round focuses on)
5. Preparation Advice & Closing (Use the preparation advice from research)

Each slide: 3-4 bullet points. Narration: 30-40 words (speakable in ~8 seconds).

Return JSON:
{{
  "company_name": "{company_name}",
  "role_title": "{role_title}",
  "slides": [
    {{
      "slide_number": 1,
      "title": "slide title",
      "bullet_points": ["point 1", "point 2", "point 3"],
      "narration_script": "spoken text for this slide"
    }}
  ],
  "total_narration_seconds": 45
}}"""

    data = call_llm(prompt, max_tokens=2000)
    slides = [VideoSlide(**s) for s in data["slides"]]
    return VideoScript(
        company_name=data["company_name"],
        role_title=data["role_title"],
        slides=slides,
        total_narration_seconds=data["total_narration_seconds"]
    )

def _build_slides(script: VideoScript) -> list:
    prs = Presentation()
    prs.slide_width = Inches(16)
    prs.slide_height = Inches(9)
    colors = ["1E3A5F", "1D4ED8", "2563EB", "7C3AED", "15803D"]

    for i, slide_data in enumerate(script.slides):
        slide = prs.slides.add_slide(prs.slide_layouts[6])
        bg = slide.background.fill
        bg.solid()
        bg.fore_color.rgb = RGBColor.from_string(colors[i])

        title_box = slide.shapes.add_textbox(Inches(0.5), Inches(0.5), Inches(15), Inches(1.5))
        p = title_box.text_frame.paragraphs[0]
        p.text = slide_data.title
        p.font.size = Pt(44)
        p.font.bold = True
        p.font.color.rgb = RGBColor(255, 255, 255)

        content_box = slide.shapes.add_textbox(Inches(0.5), Inches(2.2), Inches(15), Inches(6))
        tf = content_box.text_frame
        tf.word_wrap = True
        for j, bullet in enumerate(slide_data.bullet_points):
            p = tf.paragraphs[j] if j == 0 else tf.add_paragraph()
            p.text = f"• {bullet}"
            p.font.size = Pt(28)
            p.font.color.rgb = RGBColor(220, 235, 255)

    pptx_path = "/tmp/intro_slides.pptx"
    prs.save(pptx_path)
    os.system(f"libreoffice --headless --convert-to png --outdir /tmp {pptx_path}")
    return [f"/tmp/intro_slides.{i+1}.png" for i in range(5)]

def _generate_audio(script: VideoScript) -> list:
    paths = []
    for slide in script.slides:
        tts = gTTS(text=slide.narration_script, lang='en', slow=False)
        path = f"/tmp/audio_{slide.slide_number}.mp3"
        tts.save(path)
        paths.append(path)
    return paths

def _stitch_video(slide_paths, audio_paths, output_path) -> str:
    clips = []
    for i, (img, audio) in enumerate(zip(slide_paths, audio_paths)):
        clip = f"/tmp/clip_{i}.mp4"
        subprocess.run([
            "ffmpeg", "-y", "-loop", "1", "-i", img,
            "-i", audio, "-c:v", "libx264", "-tune", "stillimage",
            "-c:a", "aac", "-b:a", "128k", "-shortest",
            "-pix_fmt", "yuv420p", clip
        ], capture_output=True)
        clips.append(clip)

    concat = "/tmp/concat.txt"
    with open(concat, "w") as f:
        for c in clips:
            f.write(f"file '{c}'\\n")

    subprocess.run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0",
        "-i", concat, "-c", "copy", output_path
    ], capture_output=True)

    return output_path
