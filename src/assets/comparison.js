const profiles = [
  { title: 'Tân cổ điển', slug: 'phong-cach-neoclassical', form: 'Bố cục đối xứng, trục rõ, phào chỉ tiết chế.', materials: 'Gỗ, đá và thạch cao.', aesthetic: 'Trật tự và tỷ lệ lấy cảm hứng từ kiến trúc cổ điển.' },
  { title: 'Modern', slug: 'phong-cach-modern', form: 'Khối hình học, đường thẳng, mặt bằng mở.', materials: 'Thép, kính và các bề mặt gỗ phẳng.', aesthetic: 'Công năng và cấu tạo định hướng hình thức.' },
  { title: 'Scandinavian', slug: 'phong-cach-scandinavian', form: 'Đường nét gọn, đồ rời thanh thoát.', materials: 'Gỗ sáng, len và vải dệt.', aesthetic: 'Sự tiện dụng, ánh sáng và cảm giác ấm áp.' },
  { title: 'Minimalism', slug: 'phong-cach-minimalism', form: 'Khối đơn giản, mặt phẳng liền mạch, khoảng trống rõ.', materials: 'Gỗ, đá, kính và bề mặt sơn mờ.', aesthetic: 'Giảm chi tiết để làm rõ tỷ lệ, ánh sáng và chất liệu.' }
];

document.querySelectorAll('[data-compare]').forEach((select, index) => {
  profiles.forEach((profile, position) => select.add(new Option(profile.title, position)));
  select.value = index;
  const panel = select.nextElementSibling;
  const render = () => {
    const profile = profiles[select.value];
    const heading = document.createElement('h2');
    heading.textContent = profile.title;
    const list = document.createElement('dl');
    for (const [label, value] of [['Hình khối', profile.form], ['Vật liệu', profile.materials], ['Thẩm mỹ', profile.aesthetic]]) {
      const term = document.createElement('dt');
      term.textContent = label;
      const detail = document.createElement('dd');
      detail.textContent = value;
      list.append(term, detail);
    }
    const link = document.createElement('a');
    link.href = '/phong-cach/' + profile.slug + '/';
    link.textContent = 'Đọc bài về ' + profile.title;
    panel.replaceChildren(heading, list, link);
  };
  select.addEventListener('change', render);
  render();
});
