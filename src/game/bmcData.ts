export type RouteId = 'west' | 'north' | 'east';

export type BmcBlockCode = 'CS' | 'VP' | 'CH' | 'CR' | 'RS' | 'KR' | 'KA' | 'KP' | 'CS_COST';

export interface RouteInfo {
  id: RouteId;
  name: string;
  subtitle: string;
  obstacleTheme: string;
  colorHex: string;
  colorNum: number;
  signAngle: number;
}

export interface BmcStation {
  id: string;
  order: number;
  code: BmcBlockCode;
  shortCode: string;
  title: string;
  englishTitle: string;
  route: RouteId;
  x: number;
  z: number;
  accentHex: string;
  accentNum: number;
  summaryNote: string;
  caseStudyTitle: string;
  caseStudyScenario: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  canvasExample: string;
}

export const ROUTES: Record<RouteId, RouteInfo> = {
  west: {
    id: 'west',
    name: 'Rute Barat · Pantai Pelanggan',
    subtitle: 'Pasar Pesisir & Distribusi Nilai',
    obstacleTheme: 'Rakit Sungai, Tong Pasar Menggelinding & Lompat Batang Kelapa',
    colorHex: '#D97706',
    colorNum: 0xd97706,
    signAngle: Math.PI * 0.5,
  },
  north: {
    id: 'north',
    name: 'Rute Utara · Lembah Relasi',
    subtitle: 'Jembatan Gantung & Arus Pendapatan',
    obstacleTheme: 'Jembatan Kayu Gantung, Kincir Bambu Berputar & Geiser Angin',
    colorHex: '#0284C7',
    colorNum: 0x0284c7,
    signAngle: 0,
  },
  east: {
    id: 'east',
    name: 'Rute Timur · Kawah Produksi',
    subtitle: 'Terasering Mitra & Struktur Biaya',
    obstacleTheme: 'Teras Batu Bertingkat, Lubang Uap Kawah & Lift Batu Kuno',
    colorHex: '#059669',
    colorNum: 0x059669,
    signAngle: -Math.PI * 0.5,
  },
};

export const BMC_STATIONS: BmcStation[] = [
  {
    id: 'bmc-cs',
    order: 1,
    code: 'CS',
    shortCode: 'CS',
    title: 'Segmen Pelanggan',
    englishTitle: 'Customer Segments',
    route: 'west',
    x: -14,
    z: 12,
    accentHex: '#D97706',
    accentNum: 0xf59e0b,
    summaryNote: 'Menentukan kelompok target pembeli atau pengguna paling potensial yang dilayani bisnis.',
    caseStudyTitle: 'Studi Kasus: Kopi Keliling Ramah Lingkungan "KopiNusa"',
    caseStudyScenario:
      'Siswa SMK mendirikan usaha gerobak kopi listrik di dekat kawasan kampus dan perkantoran. Mereka harus menentukan siapa pembeli utama agar promosi dan varian rasa tepat sasaran.',
    question:
      'Manakah penentuan Customer Segments yang paling tepat dan spesifik untuk usaha KopiNusa tersebut?',
    options: [
      'Semua penduduk kota dari segala usia tanpa membedakan kebiasaan minum kopi',
      'Mahasiswa dan pekerja kantoran usia 18–35 tahun yang mencari kopi cepat saji harga terjangkau',
      'Hanya pemilik pabrik biji kopi skala ekspor di luar negeri',
      'Masyarakat yang tidak pernah membeli minuman kemasan di luar rumah',
    ],
    correctIndex: 1,
    explanation:
      'Customer Segments yang baik harus spesifik (demografis, geografis, dan perilaku) sehingga produk dan pesan pemasaran lebih efektif.',
    canvasExample: 'Mahasiswa & pekerja muda (18–35 th) area kampus/perkantoran',
  },
  {
    id: 'bmc-vp',
    order: 2,
    code: 'VP',
    shortCode: 'VP',
    title: 'Proposisi Nilai',
    englishTitle: 'Value Propositions',
    route: 'west',
    x: -34,
    z: 4,
    accentHex: '#EA580C',
    accentNum: 0xea580c,
    summaryNote: 'Keunggulan unik dan manfaat nyata yang membuat pelanggan memilih produk kita dibanding pesaing.',
    caseStudyTitle: 'Studi Kasus: Tas Daur Ulang Spanduk "ReBag Studio"',
    caseStudyScenario:
      'Banyak tas laptop dijual di pasaran, tetapi ReBag Studio mengolah limbah spanduk bekas menjadi tas tahan air dengan motif unik satu-satunya di dunia untuk tiap produk.',
    question:
      'Apa inti Value Proposition (Proposisi Nilai) yang ditawarkan ReBag Studio kepada pelanggannya?',
    options: [
      'Menjual tas dengan harga paling murah tanpa mempedulikan kualitas jahitan',
      'Tas tahan air bermotif unik edisi tunggal yang ramah lingkungan dari limbah daur ulang',
      'Meniru desain tas mewah merek luar negeri agar tampak sama persis',
      'Menggunakan bahan plastik sekali pakai agar biaya produksi nol',
    ],
    correctIndex: 1,
    explanation:
      'Value Proposition menjawab masalah pelanggan dan memberi nilai tambah unik—dalam kasus ini ketahanan air, desain eksklusif, dan kepedulian lingkungan.',
    canvasExample: 'Tas tahan air motif eksklusif 1-of-1 dari bahan daur ulang',
  },
  {
    id: 'bmc-ch',
    order: 3,
    code: 'CH',
    shortCode: 'CH',
    title: 'Saluran Distribusi',
    englishTitle: 'Channels',
    route: 'west',
    x: -30,
    z: -16,
    accentHex: '#B45309',
    accentNum: 0xd97706,
    summaryNote: 'Cara bisnis menjangkau, mengedukasi, menjual, dan mengantarkan nilai kepada pelanggan.',
    caseStudyTitle: 'Studi Kasus: Camilan Keripik Talas "TalasKu"',
    caseStudyScenario:
      'TalasKu memproduksi keripik talas rendah minyak. Pembeli utama adalah pelajar dan pekerja muda yang aktif berbelanja daring sekaligus sering jajan di bazar sekolah.',
    question:
      'Kombinasi Channels (Saluran) mana yang paling efektif menjangkau segmen pelanggan TalasKu?',
    options: [
      'Hanya menunggu pembeli datang langsung ke dapur rumah tanpa papan nama',
      'Mengiklankan produk lewat koran cetak luar negeri saja',
      'Marketplace online, media sosial (TikTok/Instagram), serta titip jual di koperasi & bazar sekolah',
      'Mengirim surat pos ke alamat acak di seluruh provinsi',
    ],
    correctIndex: 2,
    explanation:
      'Channels mencakup saluran komunikasi (media sosial) dan saluran penjualan/pengiriman (marketplace & bazar) yang sesuai kebiasaan target pasar.',
    canvasExample: 'Instagram/TikTok Shop, Marketplace, & Koperasi Sekolah',
  },
  {
    id: 'bmc-cr',
    order: 4,
    code: 'CR',
    shortCode: 'CR',
    title: 'Hubungan Pelanggan',
    englishTitle: 'Customer Relationships',
    route: 'north',
    x: -9,
    z: -10,
    accentHex: '#0284C7',
    accentNum: 0x0ea5e9,
    summaryNote: 'Strategi menjaga interaksi, kepuasan, dan loyalitas pelanggan agar terus membeli ulang.',
    caseStudyTitle: 'Studi Kasus: Jasa Desain Poster & Feed UMKM "KaryaVisual"',
    caseStudyScenario:
      'KaryaVisual ingin klien UMKM lokal tidak hanya memesan satu kali, melainkan berlangganan konten promosi setiap bulan dengan rasa percaya tinggi.',
    question:
      'Bentuk Customer Relationships yang paling efektif membangun loyalitas klien UMKM adalah...',
    options: [
      'Memutus kontak setelah file desain terkirim tanpa layanan revisi',
      'Memberikan konsultasi branding personal, revisi ramah, serta kartu poin diskon langganan',
      'Membebankan denda tambahan setiap kali klien bertanya tentang progres desain',
      'Menghapus riwayat pesanan pelanggan agar tidak bisa memesan ulang',
    ],
    correctIndex: 1,
    explanation:
      'Customer Relationships berfokus pada akuisisi, retensi (pembelian ulang), dan kedekatan layanan seperti bantuan personal dan program loyalitas.',
    canvasExample: 'Konsultasi personal via WhatsApp, garansi revisi & poin loyalitas',
  },
  {
    id: 'bmc-rs',
    order: 5,
    code: 'RS',
    shortCode: 'R$',
    title: 'Arus Pendapatan',
    englishTitle: 'Revenue Streams',
    route: 'north',
    x: 0,
    z: -34,
    accentHex: '#0369A1',
    accentNum: 0x0284c7,
    summaryNote: 'Sumber pemasukan uang yang diperoleh bisnis dari setiap nilai yang diterima pelanggan.',
    caseStudyTitle: 'Studi Kasus: Aplikasi Belajar Coding Interaktif "KodeKita"',
    caseStudyScenario:
      'KodeKita menyediakan modul dasar gratis untuk menarik siswa SMA/SMK, lalu menawarkan kelas proyek bersertifikat dan bimbingan mentor bagi yang ingin fitur lanjutan.',
    question:
      'Model Revenue Streams (Arus Pendapatan) apakah yang diterapkan oleh KodeKita?',
    options: [
      'Model Freemium & Langganan (gratis fitur dasar, berbayar untuk kelas premium & sertifikat)',
      'Hanya mengandalkan donasi sukarela tanpa produk yang jelas',
      'Menjual data pribadi siswa kepada pihak ketiga yang tidak dikenal',
      'Membagikan seluruh layanan berbayar secara gratis selamanya tanpa sumber pemasukan',
    ],
    correctIndex: 0,
    explanation:
      'Freemium + Subscription adalah arus pendapatan populer di ekonomi kreatif digital karena menurunkan hambatan coba sekaligus menghasilkan pendapatan berulang.',
    canvasExample: 'Freemium, langganan kelas proyek bulanan & biaya sertifikasi',
  },
  {
    id: 'bmc-kr',
    order: 6,
    code: 'KR',
    shortCode: 'KR',
    title: 'Sumber Daya Utama',
    englishTitle: 'Key Resources',
    route: 'north',
    x: -14,
    z: -42,
    accentHex: '#0EA5E9',
    accentNum: 0x38bdf8,
    summaryNote: 'Aset terpenting (fisik, intelektual, manusia, finansial) agar model bisnis dapat beroperasi.',
    caseStudyTitle: 'Studi Kasus: Studio Batik Eco-Print "WarnaAlam"',
    caseStudyScenario:
      'WarnaAlam memproduksi kain eco-print dari daun jati dan pewarna alami khas daerah. Keunggulan mereka terletak pada resep fiksasi warna dan keahlian perajin.',
    question:
      'Manakah kombinasi Key Resources (Sumber Daya Utama) yang paling krusial bagi WarnaAlam?',
    options: [
      'Gedung pencakar langit di pusat kota dan armada pesawat kargo',
      'Resep pewarna alami (intelektual), alat kukus/cap (fisik), dan perajin terampil (SDM)',
      'Akun media sosial tanpa adanya kain, pewarna, maupun perajin',
      'Meja rapat mewah yang tidak berhubungan dengan proses pembatikan',
    ],
    correctIndex: 1,
    explanation:
      'Key Resources terbagi menjadi fisik, intelektual (resep/merek), manusia (keahlian), dan finansial yang langsung menopang penciptaan Value Proposition.',
    canvasExample: 'Resep pewarna alami (HKI), alat produksi & perajin batik terampil',
  },
  {
    id: 'bmc-ka',
    order: 7,
    code: 'KA',
    shortCode: 'KA',
    title: 'Aktivitas Utama',
    englishTitle: 'Key Activities',
    route: 'east',
    x: 16,
    z: 10,
    accentHex: '#059669',
    accentNum: 0x10b981,
    summaryNote: 'Tindakan dan proses paling vital yang harus rutin dilakukan agar bisnis berjalan lancar.',
    caseStudyTitle: 'Studi Kasus: Platform Bank Sampah Digital "HijauPoin"',
    caseStudyScenario:
      'HijauPoin menghubungkan warga sekolah dengan pengepul daur ulang melalui penimbangan sampah terpilah dan pencatatan poin tabungan di aplikasi.',
    question:
      'Apa saja Key Activities (Aktivitas Utama) yang wajib dijalankan HijauPoin setiap minggu?',
    options: [
      'Mengubah warna logo aplikasi setiap hari tanpa menimbang sampah',
      'Pengumpulan & pemilahan sampah terstandar, pemeliharaan aplikasi, serta penyaluran ke mitra daur ulang',
      'Membeli sampah dari luar negeri lalu menimbunnya di gudang sekolah',
      'Mengadakan konser musik setiap malam tanpa mengelola limbah',
    ],
    correctIndex: 1,
    explanation:
      'Key Activities adalah kegiatan operasional inti (produksi, pemecahan masalah, atau pengelolaan platform) yang mewujudkan proposisi nilai.',
    canvasExample: 'Sortir & timbang sampah, pemeliharaan aplikasi, distribusi daur ulang',
  },
  {
    id: 'bmc-kp',
    order: 8,
    code: 'KP',
    shortCode: 'KP',
    title: 'Kemitraan Utama',
    englishTitle: 'Key Partnerships',
    route: 'east',
    x: 34,
    z: 2,
    accentHex: '#047857',
    accentNum: 0x059669,
    summaryNote: 'Jaringan pemasok dan mitra strategis yang membantu efisiensi, skala, atau mengurangi risiko bisnis.',
    caseStudyTitle: 'Studi Kasus: Usaha Hydroponic Urban Farm "SegarDesa"',
    caseStudyScenario:
      'Tim kewirausahaan siswa memproduksi sayuran hidroponik segar, namun mereka tidak memiliki truk pendingin sendiri dan butuh pasokan bibit unggul terjamin.',
    question:
      'Siapakah Key Partnerships (Mitra Utama) yang paling strategis bagi SegarDesa?',
    options: [
      'Pemasok benih/nutrisi terpercaya, kurir logistik lokal, dan kantin/restoran sehat sebagai mitra serap',
      'Toko elektronik yang hanya menjual televisi dan mesin cuci',
      'Pesaing yang sengaja merusak kualitas sayuran di pasar',
      'Pihak yang tidak memiliki keterkaitan dengan rantai pasok pangan',
    ],
    correctIndex: 0,
    explanation:
      'Key Partnerships membantu bisnis fokus pada kompetensi inti dengan menggandeng pemasok bahan baku dan mitra distribusi/penjualan.',
    canvasExample: 'Pemasok benih hidroponik, kurir lokal & mitra katering sehat',
  },
  {
    id: 'bmc-cost',
    order: 9,
    code: 'CS_COST',
    shortCode: 'C$',
    title: 'Struktur Biaya',
    englishTitle: 'Cost Structure',
    route: 'east',
    x: 30,
    z: -20,
    accentHex: '#0F766E',
    accentNum: 0x0d9488,
    summaryNote: 'Seluruh komponen biaya tetap dan biaya variabel yang dikeluarkan untuk menjalankan model bisnis.',
    caseStudyTitle: 'Studi Kasus: Produksi Lilin Aromaterapi Jelantah "SinarWangi"',
    caseStudyScenario:
      'SinarWangi mengolah minyak jelantah tersaring menjadi lilin aromaterapi kemasan kaca. Mereka perlu menghitung anggaran agar harga jual tetap kompetitif dan menguntungkan.',
    question:
      'Manakah pengelompokan Cost Structure (Struktur Biaya) yang paling akurat untuk SinarWangi?',
    options: [
      'Hanya mencatat uang kembalian pelanggan tanpa menghitung bahan baku',
      'Biaya variabel (minyak jelantah, sumbu, minyak esensial, gelas) dan biaya tetap (listrik, alat pemanas, sewa lapak)',
      'Menganggap bahan kemasan dan promosi media sosial selalu gratis tanpa anggaran',
      'Menghitung keuntungan kotor saja tanpa memotong biaya produksi',
    ],
    correctIndex: 1,
    explanation:
      'Cost Structure yang sehat memetakan biaya tetap (Fixed Cost) dan biaya variabel (Variable Cost) secara rinci sehingga titik impas (BEP) terukur.',
    canvasExample: 'Biaya tetap (alat & sewa) + biaya variabel (kemasan, esens, produksi)',
  },
];
