module.exports = {
  base:"https://lichsunoithat.github.io", name:"Lịch Sử Nội Thất", date:"2026-12-03",
  nav: Object.fromEntries([...require('../../lib/content.cjs').categories().map(c => [c.slug,c.title]), ['ve-chung-toi','Ban biên tập']]),
  styles:[
    ["Art Deco","Vân nu soi gương tạo một trục thị giác cho mặt tủ. Nẹp kim loại hoặc đường ghép hình học có thể tiếp tục trục ấy sang hai cánh bên.","veneer-nu"],
    ["Bauhaus & Modernism","Thép ống và các cấu kiện lặp lại cho thấy mối quan tâm đến sản xuất công nghiệp. Bề mặt HPL là một hướng đối chiếu cho thiết kế công năng ngày nay.","phong-cach-modern"],
    ["Minimalism","Trên một hệ tủ phẳng, khe cánh và mối nối trở thành đường nét chính. Khổ tấm quyết định vị trí những đường chia nhìn thấy.","phong-cach-minimalism"],
    ["Contemporary Luxury","Một mảng veneer ghép hình có thể tạo điểm nhìn duy nhất cho căn phòng. Tỷ lệ từng lá gỗ quan trọng hơn mật độ chi tiết trang trí.","marquetry"],
    ["Indochine","Trong cách diễn giải đương đại, nhịp nan, khung và cánh gỗ tối màu tạo chiều sâu cho mặt đứng. Hướng vân giúp phân biệt khung với phần pano.","phong-cach-indochine"],
    ["Industrial & Commercial","Với không gian sử dụng thường xuyên, cạnh tấm, điểm bắt phụ kiện và đường vệ sinh là những chi tiết đáng xem cùng màu sắc của bề mặt.","phong-cach-industrial"]
  ]
};
