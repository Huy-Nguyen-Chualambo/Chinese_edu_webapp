import type { Metadata } from "next";
import { APP_NAME, ContactLine, LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: `Chính sách quyền riêng tư — ${APP_NAME}`,
  description: `Chính sách quyền riêng tư của ${APP_NAME}: dữ liệu nào được thu thập, dùng để làm gì và cách bạn kiểm soát.`,
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Chính sách quyền riêng tư" updated="12/12/2026">
      <p>
        {APP_NAME} là ứng dụng web giúp người Việt học tiếng Trung giản thể theo chuẩn HSK 3.0 (từ vựng, ngữ pháp, luyện nghe, thi thử).
        Trang này giải thích chúng tôi thu thập dữ liệu nào, dùng để làm gì và bạn có những quyền gì.
      </p>

      <h2>1. Dữ liệu chúng tôi thu thập</h2>
      <p>Bạn đăng nhập duy nhất bằng tài khoản Google. Khi đó chúng tôi nhận từ Google:</p>
      <ul>
        <li>địa chỉ email của tài khoản Google;</li>
        <li>họ tên hiển thị;</li>
        <li>địa chỉ ảnh đại diện của tài khoản Google.</li>
      </ul>
      <p>Chúng tôi chỉ yêu cầu các quyền cơ bản <code>openid</code>, <code>email</code> và <code>profile</code>. Chúng tôi <strong>không</strong> đọc email, danh bạ, lịch, Google Drive hay bất kỳ dữ liệu Google nào khác.</p>
      <p>Trong quá trình học, ứng dụng lưu dữ liệu do chính bạn tạo ra:</p>
      <ul>
        <li>tiến độ học từ vựng và lịch ôn tập (thẻ đã học, độ thuộc);</li>
        <li>kết quả bài luyện ngữ pháp, bài nghe, trò chơi và bài thi thử;</li>
        <li>điểm kinh nghiệm (XP), xu, chuỗi ngày học, vật phẩm đã mua và vật phẩm đang dùng;</li>
        <li>tên hiển thị, avatar và các tùy chọn học tập bạn chọn trong trang cá nhân.</li>
      </ul>
      <p>
        Trình duyệt của bạn dùng cookie phiên đăng nhập để giữ trạng thái đăng nhập. Chúng tôi không dùng cookie quảng cáo hay công cụ theo dõi của bên thứ ba.
        Giọng đọc tiếng Trung dùng bộ đọc có sẵn trong trình duyệt của bạn; âm thanh không được gửi về máy chủ của chúng tôi.
      </p>

      <h2>2. Mục đích sử dụng</h2>
      <ul>
        <li>xác thực bạn và hiển thị tài khoản của bạn;</li>
        <li>lưu và đồng bộ tiến độ học giữa các lần đăng nhập, các thiết bị;</li>
        <li>tính điểm, chuỗi ngày học, bảng xếp hạng tuần và phần thưởng trong ứng dụng;</li>
        <li>duy trì an toàn và chống lạm dụng (ví dụ giới hạn số lượt nhận thưởng mỗi ngày).</li>
      </ul>
      <p>Chúng tôi không bán dữ liệu cá nhân, không dùng dữ liệu để quảng cáo và không chia sẻ cho bên thứ ba vì mục đích thương mại.</p>

      <h2>3. Thông tin hiển thị cho người dùng khác</h2>
      <p>
        Bảng xếp hạng tuần hiển thị tên hiển thị và số XP của bạn cho những người dùng khác. Địa chỉ email của bạn không bao giờ hiển thị cho người khác.
        Ảnh đại diện lấy từ Google chỉ hiển thị với chính bạn. Bạn có thể đổi tên hiển thị trong trang cá nhân.
      </p>

      <h2>4. Nơi lưu trữ và bên xử lý dữ liệu</h2>
      <ul>
        <li><strong>Google</strong> — cung cấp dịch vụ đăng nhập bằng tài khoản Google.</li>
        <li><strong>Supabase</strong> — lưu trữ cơ sở dữ liệu và quản lý xác thực. Dữ liệu của mỗi người dùng được bảo vệ bằng chính sách phân quyền theo hàng (Row Level Security): người dùng chỉ đọc và ghi được dữ liệu của mình.</li>
        <li><strong>Vercel</strong> — lưu trữ và phân phối trang web.</li>
      </ul>
      <p>Các bên này xử lý dữ liệu theo chính sách riêng của họ và chỉ để vận hành dịch vụ cho chúng tôi.</p>

      <h2>5. Thời gian lưu trữ và xóa dữ liệu</h2>
      <p>
        Chúng tôi giữ dữ liệu tài khoản và tiến độ học chừng nào tài khoản của bạn còn tồn tại. Bạn có thể yêu cầu xem, sửa hoặc xóa hoàn toàn tài khoản cùng toàn bộ dữ liệu liên quan bất kỳ lúc nào bằng cách liên hệ: <ContactLine />.
        Chúng tôi sẽ xử lý yêu cầu xóa trong vòng 30 ngày. Bạn cũng có thể thu hồi quyền truy cập của ứng dụng tại{" "}
        <a className="font-semibold text-grape underline" href="https://myaccount.google.com/permissions" rel="noopener noreferrer" target="_blank">myaccount.google.com/permissions</a>.
      </p>

      <h2>6. Trẻ em</h2>
      <p>Dịch vụ không dành cho trẻ em dưới 13 tuổi. Nếu bạn là phụ huynh và phát hiện con mình đã tạo tài khoản, vui lòng liên hệ để chúng tôi xóa dữ liệu.</p>

      <h2>7. Thay đổi chính sách</h2>
      <p>Khi chính sách thay đổi, chúng tôi sẽ cập nhật ngày ở đầu trang này. Việc tiếp tục sử dụng dịch vụ sau khi cập nhật nghĩa là bạn đồng ý với nội dung mới.</p>

      <h2>8. Liên hệ</h2>
      <p>Mọi câu hỏi về quyền riêng tư, vui lòng liên hệ: <ContactLine />.</p>

      <hr className="border-ink/10" />

      <h2 lang="en">Summary in English</h2>
      <p lang="en">
        {APP_NAME} is a web app for Vietnamese speakers learning Simplified Chinese (HSK 3.0). You sign in only with your Google account.
        We receive your email address, display name and profile picture URL from Google (scopes: openid, email, profile) and nothing else from your Google account.
        We store the learning data you create in the app (study progress, quiz and exam results, XP, coins, streaks, profile preferences) in a Supabase database protected by row-level security.
        Your display name and weekly XP are visible to other users on the leaderboard; your email is never shown to others.
        We do not sell personal data, show ads or use third-party tracking. Google (sign-in), Supabase (database and authentication) and Vercel (hosting) process data only to run the service.
        You can request access, correction or deletion of your data at any time via the contact link above; deletion requests are handled within 30 days.
      </p>
    </LegalPage>
  );
}
