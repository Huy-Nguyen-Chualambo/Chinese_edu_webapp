import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, ContactLine, LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: `Điều khoản sử dụng — ${APP_NAME}`,
  description: `Điều khoản sử dụng dịch vụ ${APP_NAME}.`,
};

export default function TermsPage() {
  return (
    <LegalPage title="Điều khoản sử dụng" updated="12/12/2026">
      <p>
        Khi tạo tài khoản và sử dụng {APP_NAME}, bạn đồng ý với các điều khoản dưới đây. Việc thu thập và sử dụng dữ liệu được mô tả trong{" "}
        <Link href="/privacy" className="font-semibold text-grape underline">Chính sách quyền riêng tư</Link>.
      </p>

      <h2>1. Dịch vụ</h2>
      <p>{APP_NAME} cung cấp công cụ học tiếng Trung giản thể theo HSK 3.0: thẻ từ vựng, ôn tập lặp lại ngắt quãng, ngữ pháp, luyện nghe và thi thử. Dịch vụ miễn phí và được cung cấp “nguyên trạng”.</p>

      <h2>2. Tài khoản</h2>
      <ul>
        <li>Bạn đăng nhập bằng tài khoản Google của mình và chịu trách nhiệm về hoạt động trong tài khoản đó.</li>
        <li>Không dùng công cụ tự động hoặc lỗ hổng để gian lận điểm, xu hay bảng xếp hạng.</li>
        <li>Tên hiển thị không được chứa nội dung xúc phạm, mạo danh hoặc vi phạm pháp luật.</li>
      </ul>

      <h2>3. Nội dung học tập</h2>
      <p>
        Nội dung do dự án biên soạn (giải thích ngữ pháp, câu ví dụ, bài nghe, đề thi mẫu, âm Hán-Việt) được cung cấp để tham khảo và có thể còn sai sót.
        Đề thi thử chỉ mang tính luyện tập, không phải đề thi chính thức và không bảo đảm kết quả của kỳ thi HSK thật.
        Dữ liệu từ điển và câu ví dụ lấy từ các nguồn mở như CC-CEDICT, CVDICT, Tatoeba theo giấy phép của từng nguồn.
      </p>

      <h2>4. Sở hữu và giấy phép</h2>
      <p>Mã nguồn và nội dung tự biên soạn của dự án được công bố tại kho mã nguồn của dự án. Dữ liệu từ nguồn bên thứ ba tuân theo giấy phép gốc của chúng. Bạn không được sao chép dịch vụ để mạo danh {APP_NAME}.</p>

      <h2>5. Giới hạn trách nhiệm</h2>
      <p>Chúng tôi cố gắng duy trì dịch vụ ổn định nhưng không bảo đảm dịch vụ luôn liên tục hoặc không có lỗi. Trong phạm vi pháp luật cho phép, chúng tôi không chịu trách nhiệm về thiệt hại gián tiếp phát sinh từ việc sử dụng dịch vụ.</p>

      <h2>6. Chấm dứt</h2>
      <p>Bạn có thể ngừng sử dụng và yêu cầu xóa tài khoản bất kỳ lúc nào. Chúng tôi có thể khóa tài khoản vi phạm điều khoản này.</p>

      <h2>7. Thay đổi điều khoản và liên hệ</h2>
      <p>Điều khoản có thể được cập nhật; ngày cập nhật hiển thị ở đầu trang. Mọi câu hỏi, vui lòng liên hệ: <ContactLine />.</p>
    </LegalPage>
  );
}
