/* ===== CÀI ĐẶT CHUNG =====
   Sau này muốn bật đặt món / gọi món online chỉ cần sửa ở đây. */
window.ORDER = {
  // false = chưa có đặt món online (nút "Gọi món" đang mở Zalo của quán).
  // true  = hiện nút "Thêm" ở từng món trong thực đơn. Web sẽ phát sự kiện "bo:add"
  //         (kèm thông tin món) để phần giỏ hàng/đặt món sau này lắng nghe.
  enabled: false,
  // Link trang gọi món (ví dụ app gọi món của quán). Để "" thì nút "Gọi món" mở Zalo.
  url: ""
};
