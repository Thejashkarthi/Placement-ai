import boto3
import os
from botocore.exceptions import ClientError

_s3 = boto3.client(
    "s3",
    aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
    aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
    region_name=os.getenv("AWS_REGION", "ap-south-1"),
)

BUCKET = os.getenv("S3_BUCKET_NAME", "placementai-videos")
REGION = os.getenv("AWS_REGION", "ap-south-1")
CLOUDFRONT_DOMAIN = os.getenv("CLOUDFRONT_DOMAIN", "")

def get_video_url(s3_key: str) -> str:
    if CLOUDFRONT_DOMAIN:
        return f"https://{CLOUDFRONT_DOMAIN}/{s3_key}"
    return f"https://{BUCKET}.s3.{REGION}.amazonaws.com/{s3_key}"

def upload_video_to_s3(file_path: str, s3_key: str) -> str:
    try:
        _s3.upload_file(
            Filename=file_path,
            Bucket=BUCKET,
            Key=s3_key,
            ExtraArgs={
                "ContentType": "video/mp4",
                "CacheControl": "max-age=86400",
            }
        )
        return get_video_url(s3_key)
    except ClientError as e:
        raise RuntimeError(f"S3 upload failed: {e}")

def upload_resume_to_s3(file_bytes: bytes, student_id: str, filename: str) -> str:
    s3_key = f"resumes/{student_id}/{filename}"
    try:
        _s3.put_object(
            Bucket=BUCKET,
            Key=s3_key,
            Body=file_bytes,
            ContentType="application/pdf",
        )
        return get_video_url(s3_key)
    except ClientError as e:
        raise RuntimeError(f"S3 resume upload failed: {e}")

def delete_from_s3(s3_key: str) -> bool:
    try:
        _s3.delete_object(Bucket=BUCKET, Key=s3_key)
        return True
    except ClientError:
        return False

def get_s3_url(s3_key: str) -> str:
    return f"https://{BUCKET}.s3.{REGION}.amazonaws.com/{s3_key}"
