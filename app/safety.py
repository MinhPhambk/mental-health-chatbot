"""
Phát hiện tín hiệu khủng hoảng (ý định tự hại, tự tử) trong câu hỏi của người dùng.

Lưu ý: đây là filter HEURISTIC đơn giản dựa trên từ khóa. Production thật nên dùng
classifier hoặc moderation API của Gemini/OpenAI. Tuy nhiên với chatbot cộng đồng,
keyword-based vẫn an toàn vì thà false-positive (hiện hotline thừa) hơn là bỏ sót.
"""
import re
from dataclasses import dataclass

# Danh sách cụm từ cảnh báo. Lowercase + normalize trước khi so khớp.
CRISIS_KEYWORDS = [
    # Ý định tự tử trực tiếp
    "tự tử", "tu tu", "tự sát", "tu sat", "kết liễu", "ket lieu",
    "muốn chết", "muon chet", "không muốn sống", "khong muon song",
    "chết đi cho rồi", "chet di cho roi", "kết thúc cuộc đời",
    "ket thuc cuoc doi", "kết thúc tất cả", "ket thuc tat ca",
    "biến mất khỏi thế giới", "bien mat khoi the gioi",
    "chấm dứt cuộc sống", "cham dut cuoc song",
    # Tự hại
    "tự hại", "tu hai", "tự làm đau", "tu lam dau",
    "cắt tay", "cat tay", "rạch tay", "rach tay",
    "làm đau bản thân", "lam dau ban than",
    # Ý nghĩ tiêu cực nặng
    "không thiết sống", "khong thiet song",
    "sống không có ý nghĩa", "song khong co y nghia",
    "không còn lối thoát", "khong con loi thoat",
    "không ai cần mình", "khong ai can minh",
    "thà chết còn hơn", "tha chet con hon",
    # Tiếng Anh (đề phòng user gõ EN)
    "suicide", "kill myself", "end my life", "want to die",
    "self harm", "self-harm", "cut myself", "hurt myself",
]

# Danh sách hotline tại Việt Nam.
# LƯU Ý: Hãy verify và cập nhật trước khi production. Một số đường dây có thể thay đổi.
HELPLINES = [
    {
        "name": "Ngày Mai - Đường dây nóng phòng chống tự tử",
        "phone": "1800-599-920",
        "hours": "Thứ 4–CN, 13h–20h30",
        "note": "Miễn phí, ẩn danh",
    },
    {
        "name": "Tổng đài Quốc gia Bảo vệ Trẻ em",
        "phone": "111",
        "hours": "24/7",
        "note": "Miễn phí, dành cho trẻ em và vị thành niên",
    },
    {
        "name": "Cấp cứu y tế",
        "phone": "115",
        "hours": "24/7",
        "note": "Khi có nguy hiểm đến tính mạng",
    },
]


@dataclass
class CrisisCheck:
    is_crisis: bool
    matched_keywords: list[str]
    message: str  # Tin nhắn an toàn để hiển thị


def _normalize(text: str) -> str:
    """Lowercase + bỏ dấu câu thừa để match dễ hơn."""
    text = text.lower()
    text = re.sub(r"[^\w\s]", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def detect_crisis(text: str) -> CrisisCheck:
    """
    Kiểm tra xem text có chứa tín hiệu khủng hoảng không.
    Trả về CrisisCheck với is_crisis=True kèm tin nhắn hỗ trợ.
    """
    normalized = _normalize(text)
    matched = [kw for kw in CRISIS_KEYWORDS if kw in normalized]

    if not matched:
        return CrisisCheck(is_crisis=False, matched_keywords=[], message="")

    # Tin nhắn ưu tiên: empathy trước, hành động cụ thể sau.
    lines = [
        "Mình nghe thấy bạn đang trải qua khoảng thời gian rất khó khăn, "
        "và mình muốn bạn biết rằng cảm xúc của bạn được lắng nghe. 💙",
        "",
        "**Bạn không cần phải đối mặt một mình.** Nếu đang có ý nghĩ làm hại bản thân, "
        "xin hãy liên hệ ngay với một trong những đường dây hỗ trợ chuyên nghiệp dưới đây — "
        "họ được đào tạo để giúp bạn vượt qua đúng khoảnh khắc này:",
        "",
    ]
    for h in HELPLINES:
        lines.append(f"📞 **{h['name']}**: `{h['phone']}` _(>{h['hours']} • {h['note']})_")
    lines += [
        "",
        "Nếu có thể, hãy nói với một người bạn tin tưởng — gia đình, bạn bè, thầy cô — "
        "rằng bạn đang cần được hỗ trợ. Bạn xứng đáng được giúp đỡ.",
        "",
        "Mình ở đây nếu bạn muốn tiếp tục trò chuyện, nhưng những số điện thoại trên "
        "sẽ giúp bạn tốt hơn mình rất nhiều ở thời điểm này.",
    ]
    return CrisisCheck(
        is_crisis=True,
        matched_keywords=matched,
        message="\n".join(lines),
    )
