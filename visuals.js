// Visual memory anchors, chapter illustrations & interactive SVG concept diagrams
window.VISUALS_DATA = {
  heroImage: 'assets/hero-study.jpg',

  chapters: {
    1: {
      image: 'assets/ch1.jpg',
      accent: '#818cf8',
      shortTitle: 'Nền tảng & Phương pháp',
      chips: ['Montchrétien (1615)', 'Trừu tượng hóa KH', '4 Chức năng', 'Quy luật vs Chính sách'],
      diagrams: ['history_schools', 'functions_ch1'],
    },
    2: {
      image: 'assets/ch2.jpg',
      accent: '#10b981',
      shortTitle: 'Hàng hóa & Thị trường',
      chips: ['2 Thuộc tính HH', '2 Mặt lao động', '5 Chức năng tiền', 'Quy luật giá trị'],
      diagrams: ['commodity_props', 'money_functions', 'value_law'],
    },
    3: {
      image: 'assets/ch3.svg',
      accent: '#f59e0b',
      shortTitle: 'Giá trị thặng dư',
      chips: ['T - H - T\'', 'G = c + v + m', 'm Tuyệt đối / Tương đối', 'Tích tụ & Tập trung'],
      diagrams: ['capital_formula', 'surplus_value', 'capital_types'],
    },
    4: {
      image: 'assets/ch4.jpg',
      accent: '#a855f7',
      shortTitle: 'Cạnh tranh & Độc quyền',
      chips: ['Cartel → Trust', 'Tư bản tài chính', 'Xuất khẩu tư bản', 'Độc quyền Nhà nước'],
      diagrams: ['monopoly_forms'],
    },
    5: {
      image: 'assets/ch5.jpg',
      accent: '#f43f5e',
      shortTitle: 'KTTT XHCN & Lợi ích',
      chips: ['KT Nhà nước chủ đạo', 'KT Tư nhân động lực', 'Thể chế KTTT', 'Hài hòa lợi ích'],
      diagrams: ['vn_kttt', 'interests_harmony'],
    },
    6: {
      image: 'assets/ch6.jpg',
      accent: '#06b6d4',
      shortTitle: 'CNH - HĐH & Hội nhập',
      chips: ['CMCN 1.0 → 4.0', 'Kinh tế tri thức', 'ASEAN 95 • WTO 07', 'Thế giới phẳng'],
      diagrams: ['industrial_revs', 'integration_vn'],
    },
  },

  diagrams: {
    history_schools: {
      title: '🧭 Tiến trình các trường phái KTCT',
      keywords: ['trọng thương', 'trọng nông', 'cổ điển anh', 'montchrétien', 'petty', 'smith', 'ricardo', 'quesney', 'chuyên luận'],
      svg: `
        <svg viewBox="0 0 640 150" class="concept-svg" role="img" aria-label="Tiến trình các trường phái KTCT">
          <defs>
            <marker id="arr1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#818cf8"/>
            </marker>
          </defs>
          <rect x="8" y="22" width="136" height="106" rx="14" fill="rgba(245,158,11,0.14)" stroke="#f59e0b" stroke-width="1.8"/>
          <text x="76" y="48" text-anchor="middle" fill="#fbbf24" font-size="13" font-weight="800">Trọng thương</text>
          <text x="76" y="70" text-anchor="middle" fill="currentColor" font-size="11">Lĩnh vực: Lưu thông</text>
          <text x="76" y="88" text-anchor="middle" fill="currentColor" font-size="11">Của cải = Tiền</text>
          <text x="76" y="110" text-anchor="middle" fill="#94a3b8" font-size="10.5">A. Montchrétien</text>

          <line x1="146" y1="75" x2="168" y2="75" stroke="#818cf8" stroke-width="2" marker-end="url(#arr1)"/>

          <rect x="172" y="22" width="136" height="106" rx="14" fill="rgba(16,185,129,0.14)" stroke="#10b981" stroke-width="1.8"/>
          <text x="240" y="48" text-anchor="middle" fill="#34d399" font-size="13" font-weight="800">Trọng nông</text>
          <text x="240" y="70" text-anchor="middle" fill="currentColor" font-size="11">Lĩnh vực: Nông nghiệp</text>
          <text x="240" y="88" text-anchor="middle" fill="currentColor" font-size="11">Chỉ đất tạo sản phẩm</text>
          <text x="240" y="110" text-anchor="middle" fill="#94a3b8" font-size="10.5">F. Quesney, Turgot</text>

          <line x1="310" y1="75" x2="332" y2="75" stroke="#818cf8" stroke-width="2" marker-end="url(#arr1)"/>

          <rect x="336" y="22" width="138" height="106" rx="14" fill="rgba(99,102,241,0.16)" stroke="#6366f1" stroke-width="1.8"/>
          <text x="405" y="48" text-anchor="middle" fill="#818cf8" font-size="13" font-weight="800">Cổ điển Anh</text>
          <text x="405" y="70" text-anchor="middle" fill="currentColor" font-size="11">Chuyển sang Sản xuất</text>
          <text x="405" y="88" text-anchor="middle" fill="currentColor" font-size="11">Giá trị do Lao động</text>
          <text x="405" y="110" text-anchor="middle" fill="#94a3b8" font-size="10.5">Petty, Smith, Ricardo</text>

          <line x1="476" y1="75" x2="498" y2="75" stroke="#818cf8" stroke-width="2" marker-end="url(#arr1)"/>

          <rect x="502" y="22" width="130" height="106" rx="14" fill="rgba(244,63,94,0.16)" stroke="#f43f5e" stroke-width="1.8"/>
          <text x="567" y="48" text-anchor="middle" fill="#fb7185" font-size="13" font-weight="800">Mác - Lênin</text>
          <text x="567" y="70" text-anchor="middle" fill="currentColor" font-size="11">Hòn đá tảng: m</text>
          <text x="567" y="88" text-anchor="middle" fill="currentColor" font-size="11">Trừu tượng hóa KH</text>
          <text x="567" y="110" text-anchor="middle" fill="#94a3b8" font-size="10.5">Mác, Ăngghen, Lênin</text>
        </svg>
      `,
    },

    functions_ch1: {
      title: '🧩 4 Chức năng & Quy luật vs Chính sách',
      keywords: ['chức năng', 'quy luật kinh tế', 'chính sách kinh tế', 'trừu tượng hóa', 'phương pháp'],
      svg: `
        <svg viewBox="0 0 640 145" class="concept-svg" role="img" aria-label="4 chức năng KTCT Mác Lênin">
          <rect x="10" y="14" width="144" height="58" rx="12" fill="rgba(99,102,241,0.16)" stroke="#6366f1" stroke-width="1.6"/>
          <text x="82" y="38" text-anchor="middle" fill="#818cf8" font-size="12.5" font-weight="800">1. Nhận thức</text>
          <text x="82" y="57" text-anchor="middle" fill="currentColor" font-size="10.5">Hiểu quy luật khách quan</text>

          <rect x="166" y="14" width="144" height="58" rx="12" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="1.6"/>
          <text x="238" y="38" text-anchor="middle" fill="#34d399" font-size="12.5" font-weight="800">2. Thực tiễn</text>
          <text x="238" y="57" text-anchor="middle" fill="currentColor" font-size="10.5">Cải tạo thực tiễn, vận dụng</text>

          <rect x="322" y="14" width="144" height="58" rx="12" fill="rgba(245,158,11,0.16)" stroke="#f59e0b" stroke-width="1.6"/>
          <text x="394" y="38" text-anchor="middle" fill="#fbbf24" font-size="12.5" font-weight="800">3. Tư tưởng</text>
          <text x="394" y="57" text-anchor="middle" fill="currentColor" font-size="10.5">Nền tảng tư tưởng tiến bộ</text>

          <rect x="478" y="14" width="152" height="58" rx="12" fill="rgba(6,182,212,0.16)" stroke="#06b6d4" stroke-width="1.6"/>
          <text x="554" y="38" text-anchor="middle" fill="#22d3ee" font-size="12.5" font-weight="800">4. Phương pháp luận</text>
          <text x="554" y="57" text-anchor="middle" fill="currentColor" font-size="10.5">Nền tảng cho KH kinh tế</text>

          <rect x="10" y="88" width="300" height="44" rx="11" fill="rgba(16,185,129,0.1)" stroke="#10b981" stroke-dasharray="4 3"/>
          <text x="160" y="114" text-anchor="middle" fill="currentColor" font-size="11.5" font-weight="700">Quy luật kinh tế = KHÁCH QUAN (tự tồn tại)</text>

          <rect x="322" y="88" width="308" height="44" rx="11" fill="rgba(244,63,94,0.1)" stroke="#f43f5e" stroke-dasharray="4 3"/>
          <text x="476" y="114" text-anchor="middle" fill="currentColor" font-size="11.5" font-weight="700">Chính sách kinh tế = CHỦ QUAN (con người lập)</text>
        </svg>
      `,
    },

    commodity_props: {
      title: '⚖️ 2 Thuộc tính Hàng hóa & 2 Mặt Lao động',
      keywords: ['hàng hóa', 'giá trị sử dụng', 'lao động cụ thể', 'lao động trừu tượng', 'sản xuất hàng hóa', 'thuộc tính'],
      svg: `
        <svg viewBox="0 0 640 155" class="concept-svg" role="img" aria-label="2 thuộc tính hàng hóa">
          <rect x="210" y="8" width="220" height="36" rx="18" fill="rgba(99,102,241,0.22)" stroke="#6366f1" stroke-width="1.8"/>
          <text x="320" y="31" text-anchor="middle" fill="#a5b4fc" font-size="13.5" font-weight="800">📦 HÀNG HÓA (2 thuộc tính)</text>

          <line x1="255" y1="44" x2="165" y2="68" stroke="#10b981" stroke-width="2"/>
          <line x1="385" y1="44" x2="475" y2="68" stroke="#f59e0b" stroke-width="2"/>

          <rect x="16" y="68" width="286" height="78" rx="14" fill="rgba(16,185,129,0.13)" stroke="#10b981" stroke-width="1.8"/>
          <text x="159" y="92" text-anchor="middle" fill="#34d399" font-size="13" font-weight="800">1. Giá trị sử dụng (Công dụng)</text>
          <text x="159" y="113" text-anchor="middle" fill="currentColor" font-size="11.5">Do Lao động CỤ THỂ tạo ra</text>
          <text x="159" y="132" text-anchor="middle" fill="#94a3b8" font-size="11">Phạm trù vĩnh viễn • Thỏa mãn nhu cầu</text>

          <rect x="338" y="68" width="286" height="78" rx="14" fill="rgba(245,158,11,0.13)" stroke="#f59e0b" stroke-width="1.8"/>
          <text x="481" y="92" text-anchor="middle" fill="#fbbf24" font-size="13" font-weight="800">2. Giá trị (Lao động kết tinh)</text>
          <text x="481" y="113" text-anchor="middle" fill="currentColor" font-size="11.5">Do Lao động TRỪU TƯỢNG tạo ra</text>
          <text x="481" y="132" text-anchor="middle" fill="#94a3b8" font-size="11">Phạm trù lịch sử • Đo bằng TGLĐXH cần thiết</text>
        </svg>
      `,
    },

    money_functions: {
      title: '🪙 5 Chức năng của Tiền tệ',
      keywords: ['tiền tệ', 'chức năng nào', 'lưu thông tiền tệ', 'lạm phát', 'tiền giấy', 'phương tiện'],
      svg: `
        <svg viewBox="0 0 640 130" class="concept-svg" role="img" aria-label="5 chức năng tiền tệ">
          <rect x="8" y="20" width="116" height="90" rx="12" fill="rgba(245,158,11,0.15)" stroke="#f59e0b" stroke-width="1.6"/>
          <text x="66" y="47" text-anchor="middle" font-size="20">📏</text>
          <text x="66" y="72" text-anchor="middle" fill="#fbbf24" font-size="11.5" font-weight="800">Thước đo</text>
          <text x="66" y="90" text-anchor="middle" fill="currentColor" font-size="10.5">giá trị (giá cả)</text>

          <rect x="135" y="20" width="116" height="90" rx="12" fill="rgba(16,185,129,0.15)" stroke="#10b981" stroke-width="1.6"/>
          <text x="193" y="47" text-anchor="middle" font-size="20">🔄</text>
          <text x="193" y="72" text-anchor="middle" fill="#34d399" font-size="11.5" font-weight="800">Lưu thông</text>
          <text x="193" y="90" text-anchor="middle" fill="currentColor" font-size="10.5">Môi giới trao đổi</text>

          <rect x="262" y="20" width="116" height="90" rx="12" fill="rgba(99,102,241,0.15)" stroke="#6366f1" stroke-width="1.6"/>
          <text x="320" y="47" text-anchor="middle" font-size="20">🏦</text>
          <text x="320" y="72" text-anchor="middle" fill="#818cf8" font-size="11.5" font-weight="800">Cất trữ</text>
          <text x="320" y="90" text-anchor="middle" fill="currentColor" font-size="10.5">Rút khỏi lưu thông</text>

          <rect x="389" y="20" width="116" height="90" rx="12" fill="rgba(6,182,212,0.15)" stroke="#06b6d4" stroke-width="1.6"/>
          <text x="447" y="47" text-anchor="middle" font-size="20">🧾</text>
          <text x="447" y="72" text-anchor="middle" fill="#22d3ee" font-size="11.5" font-weight="800">Thanh toán</text>
          <text x="447" y="90" text-anchor="middle" fill="currentColor" font-size="10.5">Trả nợ, thuế, chịu</text>

          <rect x="516" y="20" width="116" height="90" rx="12" fill="rgba(244,63,94,0.15)" stroke="#f43f5e" stroke-width="1.6"/>
          <text x="574" y="47" text-anchor="middle" font-size="20">🌍</text>
          <text x="574" y="72" text-anchor="middle" fill="#fb7185" font-size="11.5" font-weight="800">Thế giới</text>
          <text x="574" y="90" text-anchor="middle" fill="currentColor" font-size="10.5">Trao đổi quốc tế</text>
        </svg>
      `,
    },

    value_law: {
      title: '📈 Năng suất, Cường độ & Cung - Cầu',
      keywords: ['năng suất lao động', 'cường độ lao động', 'cung', 'cầu', 'quy luật giá trị', 'thị trường', 'giá cả'],
      svg: `
        <svg viewBox="0 0 640 140" class="concept-svg" role="img" aria-label="Năng suất và cung cầu">
          <rect x="12" y="14" width="198" height="112" rx="14" fill="rgba(16,185,129,0.13)" stroke="#10b981" stroke-width="1.6"/>
          <text x="111" y="40" text-anchor="middle" fill="#34d399" font-size="12.5" font-weight="800">Năng suất LĐ tăng ↑</text>
          <text x="111" y="65" text-anchor="middle" fill="currentColor" font-size="11.5">• Số sản phẩm ↑</text>
          <text x="111" y="85" text-anchor="middle" fill="#fbbf24" font-size="11.5" font-weight="700">• Giá trị 1 đv GIẢM ↓</text>
          <text x="111" y="105" text-anchor="middle" fill="#94a3b8" font-size="11">• Tổng giá trị KHÔNG đổi</text>

          <rect x="222" y="14" width="196" height="112" rx="14" fill="rgba(245,158,11,0.13)" stroke="#f59e0b" stroke-width="1.6"/>
          <text x="320" y="40" text-anchor="middle" fill="#fbbf24" font-size="12.5" font-weight="800">Cường độ LĐ tăng ↑</text>
          <text x="320" y="65" text-anchor="middle" fill="currentColor" font-size="11.5">• Số sản phẩm ↑</text>
          <text x="320" y="85" text-anchor="middle" fill="#34d399" font-size="11.5" font-weight="700">• Giá trị 1 đv KHÔNG đổi</text>
          <text x="320" y="105" text-anchor="middle" fill="#94a3b8" font-size="11">• Tổng giá trị TĂNG ↑</text>

          <rect x="430" y="14" width="198" height="112" rx="14" fill="rgba(99,102,241,0.14)" stroke="#6366f1" stroke-width="1.6"/>
          <text x="529" y="40" text-anchor="middle" fill="#818cf8" font-size="12.5" font-weight="800">Quan hệ Cung - Cầu</text>
          <text x="529" y="65" text-anchor="middle" fill="#fb7185" font-size="11.5" font-weight="700">Cầu > Cung → Giá > GT</text>
          <text x="529" y="86" text-anchor="middle" fill="#22d3ee" font-size="11.5" font-weight="700">Cung > Cầu → Giá &lt; GT</text>
          <text x="529" y="107" text-anchor="middle" fill="#34d399" font-size="11.5" font-weight="700">Cung = Cầu → Giá = GT</text>
        </svg>
      `,
    },

    capital_formula: {
      title: '🔑 Công thức chung của Tư bản & Sức lao động',
      keywords: ['công thức', 'lưu thông hàng hóa giản đơn', 'sức lao động', 'chìa khóa', 'tư bản là gì'],
      svg: `
        <svg viewBox="0 0 640 138" class="concept-svg" role="img" aria-label="Công thức chung của tư bản">
          <rect x="14" y="14" width="286" height="110" rx="14" fill="rgba(148,163,184,0.1)" stroke="#64748b" stroke-width="1.6"/>
          <text x="157" y="39" text-anchor="middle" fill="#94a3b8" font-size="12" font-weight="700">Lưu thông hàng hóa giản đơn</text>
          <text x="157" y="74" text-anchor="middle" fill="currentColor" font-size="22" font-weight="800">H — T — H</text>
          <text x="157" y="104" text-anchor="middle" fill="#94a3b8" font-size="11.5">Mục đích: Giá trị sử dụng (có giới hạn)</text>

          <rect x="330" y="14" width="296" height="110" rx="14" fill="rgba(245,158,11,0.14)" stroke="#f59e0b" stroke-width="1.8"/>
          <text x="478" y="39" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="800">Công thức chung của TƯ BẢN</text>
          <text x="478" y="74" text-anchor="middle" fill="#fbbf24" font-size="22" font-weight="800">T — H — T' (T + Δt)</text>
          <text x="478" y="104" text-anchor="middle" fill="currentColor" font-size="11.5">🔑 Chìa khóa tạo Δt (m): Hàng hóa Sức lao động</text>
        </svg>
      `,
    },

    surplus_value: {
      title: '💎 Ngày lao động & Giá trị thặng dư (m)',
      keywords: ['giá trị thặng dư', 'tất yếu', 'tuyệt đối', 'tương đối', 'siêu ngạch', 'tỷ suất', 'lợi nhuận', 'địa tô', 'lợi tức'],
      svg: `
        <svg viewBox="0 0 640 150" class="concept-svg" role="img" aria-label="Ngày lao động và giá trị thặng dư">
          <text x="320" y="22" text-anchor="middle" fill="#94a3b8" font-size="12" font-weight="700">NGÀY LAO ĐỘNG CỦA CÔNG NHÂN = t + t'</text>
          <rect x="24" y="34" width="296" height="40" rx="8" fill="rgba(99,102,241,0.28)" stroke="#6366f1" stroke-width="1.8"/>
          <text x="172" y="59" text-anchor="middle" fill="currentColor" font-size="13" font-weight="800">TGLĐ Tất yếu (t) → Bù giá trị v</text>

          <rect x="324" y="34" width="292" height="40" rx="8" fill="rgba(245,158,11,0.28)" stroke="#f59e0b" stroke-width="1.8"/>
          <text x="470" y="59" text-anchor="middle" fill="#fbbf24" font-size="13" font-weight="800">TGLĐ Thặng dư (t') → Tạo ra m</text>

          <rect x="24" y="88" width="186" height="50" rx="11" fill="rgba(16,185,129,0.13)" stroke="#10b981"/>
          <text x="117" y="109" text-anchor="middle" fill="#34d399" font-size="12" font-weight="800">Cấu thành giá trị</text>
          <text x="117" y="128" text-anchor="middle" fill="currentColor" font-size="12.5" font-weight="700">G = c + v + m</text>

          <rect x="224" y="88" width="192" height="50" rx="11" fill="rgba(244,63,94,0.13)" stroke="#f43f5e"/>
          <text x="320" y="109" text-anchor="middle" fill="#fb7185" font-size="12" font-weight="800">m Tuyệt đối</text>
          <text x="320" y="128" text-anchor="middle" fill="currentColor" font-size="11.5">Kéo dài ngày LĐ / tăng CĐLĐ</text>

          <rect x="430" y="88" width="186" height="50" rx="11" fill="rgba(6,182,212,0.13)" stroke="#06b6d4"/>
          <text x="523" y="109" text-anchor="middle" fill="#22d3ee" font-size="12" font-weight="800">m Tương đối</text>
          <text x="523" y="128" text-anchor="middle" fill="currentColor" font-size="11.5">Rút ngắn t (tăng NSLĐ XH)</text>
        </svg>
      `,
    },

    capital_types: {
      title: '🧱 Phân biệt 2 cặp Tư bản hay nhầm nhất!',
      keywords: ['bất biến', 'khả biến', 'cố định', 'lưu động', 'cấu tạo hữu cơ', 'tích tụ', 'tập trung', 'tích lũy'],
      svg: `
        <svg viewBox="0 0 640 148" class="concept-svg" role="img" aria-label="Phân biệt tư bản bất biến khả biến và cố định lưu động">
          <rect x="14" y="12" width="300" height="124" rx="14" fill="rgba(99,102,241,0.14)" stroke="#6366f1" stroke-width="1.8"/>
          <text x="164" y="36" text-anchor="middle" fill="#818cf8" font-size="12.5" font-weight="800">Theo VAI TRÒ TẠO RA m</text>
          <text x="32" y="64" fill="#fbbf24" font-size="12" font-weight="800">• Bất biến (c):</text>
          <text x="132" y="64" fill="currentColor" font-size="11.5">Máy móc, nguyên liệu</text>
          <text x="132" y="81" fill="#94a3b8" font-size="10.5">(Không tăng lượng giá trị)</text>
          <text x="32" y="106" fill="#34d399" font-size="12" font-weight="800">• Khả biến (v):</text>
          <text x="132" y="106" fill="currentColor" font-size="11.5">Sức lao động</text>
          <text x="132" y="123" fill="#34d399" font-size="10.5">(Nguồn gốc trực tiếp tạo m!)</text>

          <rect x="328" y="12" width="298" height="124" rx="14" fill="rgba(6,182,212,0.14)" stroke="#06b6d4" stroke-width="1.8"/>
          <text x="477" y="36" text-anchor="middle" fill="#22d3ee" font-size="12.5" font-weight="800">Theo PHƯƠNG THỨC CHUYỂN GIÁ TRỊ</text>
          <text x="346" y="64" fill="#fbbf24" font-size="12" font-weight="800">• Cố định (c1):</text>
          <text x="448" y="64" fill="currentColor" font-size="11.5">Máy móc, nhà xưởng</text>
          <text x="448" y="81" fill="#94a3b8" font-size="10.5">(Chuyển dần từng phần - khấu hao)</text>
          <text x="346" y="106" fill="#34d399" font-size="12" font-weight="800">• Lưu động (c2+v):</text>
          <text x="466" y="106" fill="currentColor" font-size="11.5">Nguyên liệu + SLĐ</text>
          <text x="466" y="123" fill="#94a3b8" font-size="10.5">(Chuyển 1 lần toàn bộ)</text>
        </svg>
      `,
    },

    monopoly_forms: {
      title: '🏛️ Nấc thang Hình thức Tổ chức Độc quyền',
      keywords: ['cartel', 'syndicate', 'trust', 'consortium', 'concern', 'độc quyền', 'tư bản tài chính', 'xuất khẩu tư bản'],
      svg: `
        <svg viewBox="0 0 640 138" class="concept-svg" role="img" aria-label="Các hình thức tổ chức độc quyền">
          <rect x="10" y="24" width="116" height="92" rx="12" fill="rgba(99,102,241,0.14)" stroke="#6366f1"/>
          <text x="68" y="50" text-anchor="middle" fill="#818cf8" font-size="13" font-weight="800">1. Cartel</text>
          <text x="68" y="72" text-anchor="middle" fill="currentColor" font-size="10.5">Thỏa thuận giá,</text>
          <text x="68" y="88" text-anchor="middle" fill="currentColor" font-size="10.5">sản lượng, thị phần</text>
          <text x="68" y="106" text-anchor="middle" fill="#94a3b8" font-size="10">Độc lập SX &amp; LT</text>

          <rect x="136" y="24" width="116" height="92" rx="12" fill="rgba(139,92,246,0.15)" stroke="#8b5cf6"/>
          <text x="194" y="50" text-anchor="middle" fill="#a78bfa" font-size="13" font-weight="800">2. Syndicate</text>
          <text x="194" y="72" text-anchor="middle" fill="currentColor" font-size="10.5">Chung ban quản trị</text>
          <text x="194" y="88" text-anchor="middle" fill="currentColor" font-size="10.5">mua - bán chung</text>
          <text x="194" y="106" text-anchor="middle" fill="#94a3b8" font-size="10">Độc lập SX</text>

          <rect x="262" y="24" width="116" height="92" rx="12" fill="rgba(168,85,247,0.16)" stroke="#a855f7"/>
          <text x="320" y="50" text-anchor="middle" fill="#c084fc" font-size="13" font-weight="800">3. Trust</text>
          <text x="320" y="72" text-anchor="middle" fill="currentColor" font-size="10.5">Thống nhất cả</text>
          <text x="320" y="88" text-anchor="middle" fill="currentColor" font-size="10.5">SX, lưu thông, TC</text>
          <text x="320" y="106" text-anchor="middle" fill="#94a3b8" font-size="10">Thành cổ đông</text>

          <rect x="388" y="24" width="116" height="92" rx="12" fill="rgba(244,63,94,0.15)" stroke="#f43f5e"/>
          <text x="446" y="50" text-anchor="middle" fill="#fb7185" font-size="12.5" font-weight="800">4. Consortium</text>
          <text x="446" y="72" text-anchor="middle" fill="currentColor" font-size="10.5">Liên kết dọc</text>
          <text x="446" y="88" text-anchor="middle" fill="currentColor" font-size="10.5">nhiều ngành</text>
          <text x="446" y="106" text-anchor="middle" fill="#94a3b8" font-size="10">Quy mô cực lớn</text>

          <rect x="514" y="24" width="116" height="92" rx="12" fill="rgba(245,158,11,0.15)" stroke="#f59e0b"/>
          <text x="572" y="50" text-anchor="middle" fill="#fbbf24" font-size="12.5" font-weight="800">5. Concern</text>
          <text x="572" y="72" text-anchor="middle" fill="currentColor" font-size="10.5">Đa ngành toàn cầu</text>
          <text x="572" y="88" text-anchor="middle" fill="currentColor" font-size="10.5">Phân tán rủi ro</text>
          <text x="572" y="106" text-anchor="middle" fill="#94a3b8" font-size="10">Cạnh tranh cao</text>
        </svg>
      `,
    },

    vn_kttt: {
      title: '🇻🇳 Vai trò các Thành phần Kinh tế ở Việt Nam',
      keywords: ['thành phần kinh tế', 'nhà nước', 'tư nhân', 'định hướng xã hội chủ nghĩa', 'thể chế', 'phân phối', 'sở hữu'],
      svg: `
        <svg viewBox="0 0 640 142" class="concept-svg" role="img" aria-label="Thành phần kinh tế Việt Nam">
          <rect x="14" y="16" width="194" height="110" rx="14" fill="rgba(244,63,94,0.15)" stroke="#f43f5e" stroke-width="1.8"/>
          <text x="111" y="42" text-anchor="middle" fill="#fb7185" font-size="13" font-weight="800">🏛️ KT Nhà nước</text>
          <text x="111" y="68" text-anchor="middle" fill="#fbbf24" font-size="12.5" font-weight="800">VAI TRÒ CHỦ ĐẠO</text>
          <text x="111" y="92" text-anchor="middle" fill="currentColor" font-size="11">Lĩnh vực then chốt,</text>
          <text x="111" y="109" text-anchor="middle" fill="currentColor" font-size="11">mở đường, điều tiết vĩ mô</text>

          <rect x="223" y="16" width="194" height="110" rx="14" fill="rgba(16,185,129,0.15)" stroke="#10b981" stroke-width="1.8"/>
          <text x="320" y="42" text-anchor="middle" fill="#34d399" font-size="13" font-weight="800">🚀 KT Tư nhân</text>
          <text x="320" y="68" text-anchor="middle" fill="#34d399" font-size="12.5" font-weight="800">ĐỘNG LỰC QUAN TRỌNG</text>
          <text x="320" y="92" text-anchor="middle" fill="currentColor" font-size="11">Thúc đẩy tăng trưởng,</text>
          <text x="320" y="109" text-anchor="middle" fill="currentColor" font-size="11">đổi mới &amp; việc làm</text>

          <rect x="432" y="16" width="194" height="110" rx="14" fill="rgba(99,102,241,0.15)" stroke="#6366f1" stroke-width="1.8"/>
          <text x="529" y="42" text-anchor="middle" fill="#818cf8" font-size="13" font-weight="800">🤝 Mục tiêu cốt lõi</text>
          <text x="529" y="68" text-anchor="middle" fill="currentColor" font-size="11.5" font-weight="700">Dân giàu • Nước mạnh</text>
          <text x="529" y="89" text-anchor="middle" fill="currentColor" font-size="11.5" font-weight="700">Dân chủ • Công bằng</text>
          <text x="529" y="110" text-anchor="middle" fill="#fbbf24" font-size="11.5" font-weight="800">Văn minh (Đảng lãnh đạo)</text>
        </svg>
      `,
    },

    interests_harmony: {
      title: '🤝 Hài hòa Quan hệ Lợi ích Kinh tế',
      keywords: ['lợi ích kinh tế', 'hài hòa', 'công đoàn', 'người lao động', 'người sử dụng lao động'],
      svg: `
        <svg viewBox="0 0 640 136" class="concept-svg" role="img" aria-label="Hài hòa quan hệ lợi ích">
          <rect x="200" y="10" width="240" height="44" rx="12" fill="rgba(244,63,94,0.16)" stroke="#f43f5e" stroke-width="1.8"/>
          <text x="320" y="37" text-anchor="middle" fill="#fb7185" font-size="13" font-weight="800">🏛️ NHÀ NƯỚC (Điều hòa chính)</text>

          <line x1="250" y1="54" x2="155" y2="78" stroke="#fbbf24" stroke-width="2"/>
          <line x1="390" y1="54" x2="485" y2="78" stroke="#fbbf24" stroke-width="2"/>
          <line x1="286" y1="102" x2="354" y2="102" stroke="#10b981" stroke-width="2" stroke-dasharray="4 3"/>

          <rect x="24" y="78" width="260" height="48" rx="12" fill="rgba(99,102,241,0.16)" stroke="#6366f1" stroke-width="1.6"/>
          <text x="154" y="99" text-anchor="middle" fill="#818cf8" font-size="12.5" font-weight="800">👷 Người lao động (Tiền công)</text>
          <text x="154" y="117" text-anchor="middle" fill="#94a3b8" font-size="11">Tổ chức bảo vệ: Công đoàn</text>

          <rect x="356" y="78" width="260" height="48" rx="12" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="1.6"/>
          <text x="486" y="99" text-anchor="middle" fill="#34d399" font-size="12.5" font-weight="800">🏢 Doanh nghiệp (Lợi nhuận)</text>
          <text x="486" y="117" text-anchor="middle" fill="#94a3b8" font-size="11">Vừa đối tác, vừa đối thủ</text>
        </svg>
      `,
    },

    industrial_revs: {
      title: '⚙️ 4 Cuộc Cách mạng Công nghiệp',
      keywords: ['cách mạng công nghiệp', 'hơi nước', 'iot', 'tri thức', 'thế giới phẳng', 'công nghiệp hóa', 'liên xô'],
      svg: `
        <svg viewBox="0 0 640 138" class="concept-svg" role="img" aria-label="4 cuộc cách mạng công nghiệp">
          <rect x="10" y="16" width="146" height="106" rx="13" fill="rgba(245,158,11,0.14)" stroke="#f59e0b" stroke-width="1.6"/>
          <text x="83" y="42" text-anchor="middle" fill="#fbbf24" font-size="13.5" font-weight="800">CMCN 1.0</text>
          <text x="83" y="64" text-anchor="middle" fill="currentColor" font-size="11.5">Nước Anh (TK XVIII)</text>
          <text x="83" y="84" text-anchor="middle" fill="currentColor" font-size="11">⚙️ Máy hơi nước</text>
          <text x="83" y="103" text-anchor="middle" fill="#94a3b8" font-size="10.5">J. Watt (1784) • Cơ khí</text>

          <rect x="168" y="16" width="146" height="106" rx="13" fill="rgba(99,102,241,0.15)" stroke="#6366f1" stroke-width="1.6"/>
          <text x="241" y="42" text-anchor="middle" fill="#818cf8" font-size="13.5" font-weight="800">CMCN 2.0</text>
          <text x="241" y="64" text-anchor="middle" fill="currentColor" font-size="11.5">Cuối XIX – đầu XX</text>
          <text x="241" y="84" text-anchor="middle" fill="currentColor" font-size="11">⚡ Điện &amp; Động cơ</text>
          <text x="241" y="103" text-anchor="middle" fill="#94a3b8" font-size="10.5">Dây chuyền hàng loạt</text>

          <rect x="326" y="16" width="146" height="106" rx="13" fill="rgba(16,185,129,0.15)" stroke="#10b981" stroke-width="1.6"/>
          <text x="399" y="42" text-anchor="middle" fill="#34d399" font-size="13.5" font-weight="800">CMCN 3.0</text>
          <text x="399" y="64" text-anchor="middle" fill="currentColor" font-size="11.5">Từ thập niên 1960</text>
          <text x="399" y="84" text-anchor="middle" fill="currentColor" font-size="11">💻 CNTT &amp; Máy tính</text>
          <text x="399" y="103" text-anchor="middle" fill="#94a3b8" font-size="10.5">Tự động hóa sản xuất</text>

          <rect x="484" y="16" width="146" height="106" rx="13" fill="rgba(6,182,212,0.16)" stroke="#06b6d4" stroke-width="1.8"/>
          <text x="557" y="42" text-anchor="middle" fill="#22d3ee" font-size="13.5" font-weight="800">CMCN 4.0</text>
          <text x="557" y="64" text-anchor="middle" fill="currentColor" font-size="11.5">Đức 2011 (Hannover)</text>
          <text x="557" y="84" text-anchor="middle" fill="currentColor" font-size="11">🤖 AI • IoT • Big Data</text>
          <text x="557" y="103" text-anchor="middle" fill="#94a3b8" font-size="10.5">Kết nối Vật lý – Số – Sinh</text>
        </svg>
      `,
    },

    integration_vn: {
      title: '🌐 Mốc Hội nhập Kinh tế Quốc tế của Việt Nam',
      keywords: ['hội nhập', 'wto', 'asean', 'apec', 'độc lập, tự chủ', 'toàn cầu hóa', 'bãi thải'],
      svg: `
        <svg viewBox="0 0 640 132" class="concept-svg" role="img" aria-label="Mốc hội nhập kinh tế quốc tế Việt Nam">
          <line x1="60" y1="54" x2="580" y2="54" stroke="#06b6d4" stroke-width="3" stroke-linecap="round"/>

          <circle cx="110" cy="54" r="14" fill="#06b6d4"/>
          <text x="110" y="30" text-anchor="middle" fill="#22d3ee" font-size="13" font-weight="800">1995</text>
          <text x="110" y="88" text-anchor="middle" fill="currentColor" font-size="12" font-weight="700">Gia nhập ASEAN</text>

          <circle cx="255" cy="54" r="14" fill="#6366f1"/>
          <text x="255" y="30" text-anchor="middle" fill="#818cf8" font-size="13" font-weight="800">1998</text>
          <text x="255" y="88" text-anchor="middle" fill="currentColor" font-size="12" font-weight="700">Gia nhập APEC</text>

          <circle cx="400" cy="54" r="14" fill="#10b981"/>
          <text x="400" y="30" text-anchor="middle" fill="#34d399" font-size="13" font-weight="800">2007</text>
          <text x="400" y="88" text-anchor="middle" fill="currentColor" font-size="12" font-weight="700">Thành viên WTO</text>

          <circle cx="540" cy="54" r="14" fill="#f59e0b"/>
          <text x="540" y="30" text-anchor="middle" fill="#fbbf24" font-size="13" font-weight="800">Nguyên tắc</text>
          <text x="540" y="88" text-anchor="middle" fill="currentColor" font-size="11.5" font-weight="700">Độc lập tự chủ +</text>
          <text x="540" y="106" text-anchor="middle" fill="#fbbf24" font-size="11.5" font-weight="700">Sức mạnh thời đại</text>
        </svg>
      `,
    },
  },

  tipsRules: [
    {
      keywords: ['montchrétien', 'chuyên luận về kinh tế chính trị', 'xuất hiện lần đầu'],
      tip: '💡 Thấy "Chuyên luận về KTCT" hoặc "thuật ngữ đầu tiên" → chọn ngay A. Montchrétien (1615)!',
    },
    {
      keywords: ['chức năng', 'bản thể luận', 'chức năng xã hội'],
      tip: '💡 Thần chú 4 chức năng: "Nhận – Thực – Tư – Phương" (Nhận thức, Thực tiễn, Tư tưởng, Phương pháp luận). Gặp "Xã hội / Bản thể luận" là bẫy!',
    },
    {
      keywords: ['trọng thương', 'trọng nông', 'cổ điển anh', 'w.petty', 'w. petty', 'a. smith', 'd. ricardo', 'quesney'],
      tip: '💡 Nhớ chuỗi 3 trường phái: Trọng thương = Lưu thông (tiền) → Trọng nông = Nông nghiệp (Quesney) → Cổ điển Anh = Sản xuất (Petty mở đường → Smith thành khoa học → Ricardo thời đại công nghiệp cơ khí).',
    },
    {
      keywords: ['quy luật kinh tế', 'chính sách kinh tế'],
      tip: '💡 Mẹo phân biệt: Quy luật kinh tế = KHÁCH QUAN (tự tồn tại). Chính sách kinh tế = CHỦ QUAN (con người lập ra dựa trên quy luật).',
    },
    {
      keywords: ['trừu tượng hóa', 'phương pháp nghiên cứu', 'lịch sử và phương pháp logic'],
      tip: '💡 Phương pháp đặc thù nhất của KTCT Mác - Lênin là Trừu tượng hóa khoa học (gạt yếu tố ngẫu nhiên để tìm bản chất tất yếu).',
    },
    {
      keywords: ['lao động cụ thể', 'lao động trừu tượng', 'giá trị sử dụng', 'hai thuộc tính'],
      tip: '💡 Thần chú vần: "Cụ – Sử | Trừu – Trị" → Lao động Cụ thể tạo Giá trị Sử dụng; Lao động Trừu tượng tạo Giá Trị.',
    },
    {
      keywords: ['năng suất lao động', 'cường độ lao động'],
      tip: '💡 Năng suất ↑ → Giá trị 1 SP GIẢM (tổng không đổi). Cường độ ↑ → Giá trị 1 SP KHÔNG ĐỔI (tổng tăng).',
    },
    {
      keywords: ['tiền tệ', 'chức năng nào', 'lưu thông tiền tệ', 'tiền giấy', 'lạm phát'],
      tip: '💡 5 chức năng tiền: Thước đo (định giá) • Lưu thông (môi giới mua bán) • Cất trữ (rút khỏi lưu thông) • Thanh toán (trả nợ/thuế) • Tiền tệ thế giới. Phát hành quá mức → Lạm phát.',
    },
    {
      keywords: ['cung', 'cầu', 'quy luật giá trị'],
      tip: '💡 Cầu > Cung → Giá tăng (> giá trị). Cung > Cầu → Giá giảm. Quy luật giá trị = quy luật cơ bản nhất của sản xuất hàng hóa.',
    },
    {
      keywords: ['công thức', 'lưu thông hàng hóa giản đơn', 'sức lao động', 'chìa khóa'],
      tip: '💡 Giản đơn: H – T – H (vì giá trị sử dụng). Tư bản: T – H – T\' (vì Δt = m). "Chìa khóa" tạo giá trị lớn hơn bản thân nó = Hàng hóa Sức lao động.',
    },
    {
      keywords: ['bất biến', 'khả biến'],
      tip: '💡 Chia c / v là theo VAI TRÒ TẠO RA m: Bất biến (c = máy móc, nguyên liệu) không đổi giá trị; chỉ Khả biến (v = sức lao động) trực tiếp tạo ra m!',
    },
    {
      keywords: ['cố định', 'lưu động'],
      tip: '💡 Chia Cố định / Lưu động là theo PHƯƠNG THỨC CHUYỂN GIÁ TRỊ: Cố định (máy móc, nhà xưởng) chuyển dần từng phần (khấu hao); Lưu động (nguyên liệu + SLĐ) chuyển hết 1 lần.',
    },
    {
      keywords: ['tích tụ', 'tập trung tư bản', 'tích lũy tư bản', 'cấu tạo hữu cơ'],
      tip: '💡 Mẹo: "Tích TỤ = TỰ lớn" (từ m, tăng tổng TB xã hội). "Tập TRUNG = CHUNG lại" (sáp nhập tư bản có sẵn, không tăng tổng TB xã hội). Tích lũy làm cấu tạo hữu cơ c/v tăng!',
    },
    {
      keywords: ['tuyệt đối', 'tương đối', 'siêu ngạch', 'ngày lao động', 'tất yếu'],
      tip: '💡 m Tuyệt đối = kéo dài ngày LĐ; m Tương đối = tăng NSLĐ xã hội (rút ngắn t); m Siêu ngạch = tăng NSLĐ cá biệt (tạm thời từng DN, hình thức biến tướng của m tương đối).',
    },
    {
      keywords: ['lợi nhuận', 'lợi tức', 'địa tô', 'tỷ suất lợi nhuận'],
      tip: '💡 Lợi nhuận, lợi tức, địa tô đều có nguồn gốc từ Giá trị thặng dư (m). Cạnh tranh giữa các ngành → hình thành Tỷ suất lợi nhuận bình quân.',
    },
    {
      keywords: ['cartel', 'syndicate', 'trust', 'consortium', 'concern'],
      tip: '💡 Chuỗi "Ca – Syn – Trút – Con – Cơn": Cartel (thỏa thuận giá/thị phần) → Syndicate (chung mua bán) → Trust (chung hết SX & tài chính) → Consortium (liên kết dọc) → Concern (đa ngành toàn cầu).',
    },
    {
      keywords: ['xuất khẩu tư bản', 'xuất khẩu hàng hóa', '1873', 'tư bản tài chính', 'độc quyền'],
      tip: '💡 Tự do cạnh tranh → xuất khẩu HÀNG HÓA. Độc quyền → xuất khẩu TƯ BẢN (tư nhân chuộng ngành lãi cao, quay vòng vốn nhanh). Tư bản tài chính = kết hợp ĐQ công nghiệp + ĐQ ngân hàng.',
    },
    {
      keywords: ['thành phần kinh tế', 'kinh tế nhà nước', 'kinh tế tư nhân', 'doanh nghiệp nhà nước'],
      tip: '💡 Bộ 3 từ khóa vàng ở VN: KT Nhà nước = CHỦ ĐẠO (lĩnh vực then chốt, QP-AN) • KT Tư nhân = ĐỘNG LỰC QUAN TRỌNG • Đảng Cộng sản lãnh đạo.',
    },
    {
      keywords: ['lợi ích kinh tế', 'hài hòa', 'công đoàn', 'thể chế', 'phân phối'],
      tip: '💡 Người LĐ: lợi ích = tiền công (Công đoàn bảo vệ). Chủ DN: lợi ích = lợi nhuận. Nhà nước giữ vai trò chính bảo đảm hài hòa các lợi ích.',
    },
    {
      keywords: ['cách mạng công nghiệp', 'hơi nước', '1784', 'iot', 'hannover', '2011', 'thế giới phẳng', 'tri thức'],
      tip: '💡 Nhớ 4 mốc CMCN: 1.0 Anh – Hơi nước (J. Watt 1784) • 2.0 Điện/dây chuyền • 3.0 CNTT/tự động hóa • 4.0 Đức 2011 (Hannover) – AI/IoT/Big Data.',
    },
    {
      keywords: ['wto', 'asean', 'apec', '1995', '2007', 'hội nhập', 'độc lập, tự chủ', 'công nghiệp hóa'],
      tip: '💡 Mốc hội nhập VN: 1995 ASEAN (cùng năm OECD nêu "Kinh tế tri thức") → 1998 APEC → 2007 WTO. Nguyên tắc: kết hợp Sức mạnh dân tộc với Sức mạnh thời đại.',
    },
  ],

  matchTipForQuestion(q) {
    if (!q) return '';
    const isNeg = /KHÔNG|SAI|ngoại trừ/i.test(q.question);
    const hay = (q.question + ' ' + q.options[q.answer]).toLowerCase();
    for (const rule of this.tipsRules) {
      if (rule.keywords.some((kw) => hay.includes(kw))) {
        return isNeg
          ? `⚠️ Câu bẫy phủ định (KHÔNG/SAI) — Hãy để ý phương án ngược lại! ${rule.tip}`
          : rule.tip;
      }
    }
    if (isNeg) {
      return '⚠️ Câu bẫy phủ định (KHÔNG/SAI): Đọc kỹ chữ in nổi! Đáp án SAI thường dùng từ cực đoan như "hoàn toàn", "tuyệt đối hóa", "tách biệt", "phủ nhận".';
    }
    return '💡 Mẹo ghi nhớ: Đọc lại cụm từ khóa cốt lõi trong đáp án đúng và liên kết với hình minh họa của chương ở trên.';
  },

  matchDiagramForQuestion(q) {
    if (!q) return null;
    const text = (q.question + ' ' + q.options[q.answer]).toLowerCase();
    // First search diagrams belonging to this question's chapter
    const chVis = this.chapters[q.chapter];
    const chDiagramIds = chVis ? chVis.diagrams : [];
    for (const id of chDiagramIds) {
      const d = this.diagrams[id];
      if (d && d.keywords.some((kw) => text.includes(kw))) return d;
    }
    // Fallback to any diagram matching keywords
    for (const d of Object.values(this.diagrams)) {
      if (d.keywords.some((kw) => text.includes(kw))) return d;
    }
    // Fallback to first diagram of the chapter
    if (chDiagramIds.length > 0) return this.diagrams[chDiagramIds[0]];
    return null;
  },
};
