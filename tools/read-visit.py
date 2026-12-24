"""Local-only parser. Input file bytes from stdin, UTF-8 JSON on stdout."""
import io
import json
import pathlib
import sys
import zipfile

engine = None


def ocr(image):
    import numpy as np
    from rapidocr_onnxruntime import RapidOCR
    global engine
    if engine is None:
        engine = RapidOCR(intra_op_num_threads=2, inter_op_num_threads=1)
    image.thumbnail((3000, 3000))
    result, _ = engine(np.asarray(image.convert("RGB"))[:, :, ::-1].copy())
    return "\n".join(row[1] for row in (result or []))


def extract(ext, source):
    if ext == "docx":
        from docx import Document
        from docx.text.paragraph import Paragraph
        with zipfile.ZipFile(source) as archive:
            if sum(i.file_size for i in archive.infolist()) > 64000000:
                raise ValueError("解压后文件过大，请拆分文档")
        source.seek(0)
        for block in Document(source).iter_inner_content():
            if isinstance(block, Paragraph):
                yield block.text
            else:
                for row in block.rows:
                    yield " | ".join(cell.text for cell in row.cells)
    elif ext == "pdf":
        import pypdfium2 as pdf
        with pdf.PdfDocument(source) as doc:
            if len(doc) > 60:
                raise ValueError("单份 PDF 最多 60 页，请拆分")
            for i in range(len(doc)):
                page = doc[i]
                text = page.get_textpage().get_text_bounded().strip()
                if not text:
                    scale = min(2.2, 2600 / max(page.get_size()))
                    text = ocr(page.render(scale=scale).to_pil())
                yield f"【第 {i + 1} 页】\n{text or '（未识别到文字）'}"
                page.close()
    elif ext in ("png", "jpg", "jpeg", "webp"):
        from PIL import Image, ImageOps
        img = Image.open(source)
        if img.width * img.height > 25000000:
            raise ValueError("图片超过 2500 万像素，请缩小后再试")
        yield ocr(ImageOps.exif_transpose(img))
    else:
        from faster_whisper import WhisperModel
        model = pathlib.Path(".visit-env/models/tiny")
        if not (model / "model.bin").exists():
            raise ValueError("请先安装本地 Whisper 模型")
        recognizer = WhisperModel(str(model.resolve()), device="cpu", compute_type="int8", cpu_threads=4)
        segments, _ = recognizer.transcribe(source, language="zh", beam_size=3, vad_filter=True)
        for s in segments:
            yield f"[{int(s.start)//60:02d}:{int(s.start)%60:02d}] {s.text.strip()}"


try:
    result = "\n".join(extract(sys.argv[1], io.BytesIO(sys.stdin.buffer.read()))).strip()
    if not result:
        raise ValueError("未提取到文字，请换用清晰材料或手动粘贴")
    print(json.dumps({"text": result}))
except Exception as err:
    message = str(err) if isinstance(err, ValueError) and not str(err).isascii() else "无法解析文件，请检查格式、加密状态或本地解析依赖"
    print(json.dumps({"error": message}))
