/**
 * DANH SÁCH SẢN PHẨM MẪU
 * -----------------------------------------------------------
 * Bạn có thể dễ dàng thêm, sửa hoặc xóa sản phẩm tại mảng bên dưới.
 * Mỗi sản phẩm gồm các trường:
 *  - id: Mã định danh duy nhất (không trùng nhau, ví dụ: "sp-01")
 *  - name: Tên sản phẩm hiển thị
 *  - price: Giá bán (kiểu số, đơn vị VNĐ, ví dụ: 35000)
 *  - category: Danh mục (ví dụ: "Đồ ăn", "Đồ uống", "Khác")
 *              Thanh lọc danh mục trên trang sẽ tự động cập nhật theo trường này!
 *  - description: Mô tả ngắn gọn hấp dẫn
 *  - image: Đường dẫn ảnh (URL ảnh online hoặc ảnh lưu trong thư mục dự án, ví dụ: "./images/banh-mi.jpg")
 */

const PRODUCTS = [
  {
    id: "sp-01",
    name: "Bánh Mì Bò Nướng Phô Mai",
    price: 35000,
    category: "Đồ ăn",
    description: "Bánh mì giòn rụm kẹp bò nướng sả thơm lừng, phủ sốt phô mai béo ngậy và đồ chua nhà làm.",
    image: "https://images.unsplash.com/photo-1600454309261-3dc9b7597637?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "sp-02",
    name: "Cơm Gà Xối Mỡ Giòn Rụm",
    price: 45000,
    category: "Đồ ăn",
    description: "Đùi gà góc tư chiên giòn da, thịt mềm ngọt, ăn kèm cơm chiên hạt tơi, dưa leo và nước mắm tỏi ớt.",
    image: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "sp-03",
    name: "Trà Đào Cam Sả",
    price: 28000,
    category: "Đồ uống",
    description: "Trà đen ủ lạnh thanh mát hòa quyện vị cam tươi, hương sả dịu nhẹ và những miếng đào giòn ngọt.",
    image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "sp-04",
    name: "Cà Phê Sữa Đá Sài Gòn",
    price: 25000,
    category: "Đồ uống",
    description: "Cà phê phin rang mộc đậm đà phối cùng sữa đặc béo thơm, đánh thức năng lượng cả ngày dài.",
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "sp-05",
    name: "Bánh Flan Caramel Trứng Gà",
    price: 18000,
    category: "Khác",
    description: "Bánh flan mềm mịn tan ngay đầu lưỡi, lớp caramel đắng nhẹ thơm nồng, chuẩn vị tráng miệng mát lạnh.",
    image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "sp-06",
    name: "Khoai Tây Lắc Phô Mai",
    price: 22000,
    category: "Khác",
    description: "Khoai tây chiên vàng giòn rụm, áo đều lớp bột phô mai mặn ngọt hấp dẫn, thích hợp ăn vặt buổi chiều.",
    image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80"
  }
];
