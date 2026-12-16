/* ===== CÀI ĐẶT CHUNG ===== */
window.ORDER = {
  // true  = khách chọn món và gửi đơn tới quán qua Zalo.
  // false = tắt giỏ hàng, trang chỉ hiện thực đơn để xem.
  enabled: true,
  // Số Zalo nhận đơn (số điện thoại của quán, không dấu cách).
  zalo: "0342423258",
  // Phí ship: chữ hiện cho khách (quán sẽ báo lại khi xác nhận đơn). Sửa tuỳ ý.
  shipNote: "Phí ship (nếu có) quán sẽ báo lại khi xác nhận đơn.",
  // Giờ nhận đơn trên web (giờ Việt Nam). Ngoài giờ này khách xem được thực đơn nhưng không gửi được đơn.
  hours: { open: "10:00", close: "21:00", tz: "Asia/Ho_Chi_Minh" },
  // Sau này có trang/app đặt món riêng thì điền link vào đây, nút "Gọi món" sẽ mở link đó.
  url: ""
};
