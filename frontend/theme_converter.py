import os
import re

target_dir = r"c:\Users\thejash\OneDrive\Desktop\AI Placement cell\placement-ai\frontend\app"

replacements = {
    # Backgrounds
    r"bg-zinc-950": "bg-white",
    r"bg-zinc-900\/50": "bg-gray-50",
    r"bg-zinc-900": "bg-gray-50",
    r"bg-zinc-800": "bg-gray-100",
    
    # Borders
    r"border-zinc-800": "border-gray-200",
    r"border-zinc-700": "border-gray-300",
    
    # Text
    r"text-zinc-400": "text-gray-500",
    r"text-zinc-300": "text-gray-600",
    r"text-zinc-200": "text-gray-700",
    r"text-zinc-500": "text-gray-400",
    r"text-white": "text-gray-900",
    
    # Blue -> Magenta/Fuchsia primary color
    r"bg-blue-600": "bg-[#C2185B]",
    r"hover:bg-blue-500": "hover:bg-[#E91E63]",
    r"text-blue-500": "text-[#C2185B]",
    r"border-blue-500": "border-[#C2185B]",
    r"border-blue-500/20": "border-[#C2185B]/20",
    r"bg-blue-500/10": "bg-[#C2185B]/10",
    r"from-blue-900/10": "from-[#C2185B]/10",
    r"bg-blue-500": "bg-[#C2185B]",
    
    # Emerald -> Maintain some green for "success" / "hired" states
    r"bg-emerald-600": "bg-emerald-600", 
    r"hover:bg-emerald-500": "hover:bg-emerald-500",
    r"text-emerald-500": "text-emerald-600",
    r"text-emerald-400": "text-emerald-500",
}

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    new_content = content
    for pattern, replacement in replacements.items():
        new_content = re.sub(pattern, replacement, new_content)

    # Some manual fixes for text-white inside colored buttons (which should stay white)
    # We replaced text-white with text-gray-900, let's revert it back for Buttons:
    # This is tricky, but often we see "text-gray-900" inside buttons like `bg-[#C2185B] text-gray-900`.
    new_content = re.sub(r'bg-\[\#C2185B\] text-gray-900', 'bg-[#C2185B] text-white', new_content)
    new_content = re.sub(r'bg-emerald-600 text-gray-900', 'bg-emerald-600 text-white', new_content)
    new_content = re.sub(r'bg-indigo-600 text-gray-900', 'bg-indigo-600 text-white', new_content)
    new_content = re.sub(r'bg-zinc-950 text-gray-900', 'bg-white text-gray-900', new_content)
    
    if content != new_content:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"Updated: {filepath}")

for root, _, files in os.walk(target_dir):
    for filename in files:
        if filename.endswith(".tsx") or filename.endswith(".ts") or filename.endswith(".js"):
            process_file(os.path.join(root, filename))

print("Theme conversion script finished.")
