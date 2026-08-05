import { HistoryItem } from "../services/historyStorage";

// Fixed test fixture -- lets you preview Results/History UI changes without
// spending real Claude API tokens on every iteration. Dev-only, see
// SettingsScreen's "Developer" section.

export const sampleQuestionText =
  "Berdasarkan gambar rajah yang diberikan, tulis sebuah karangan tentang " +
  "cara-cara menjaga alam sekitar. Panjangnya hendaklah antara 200 hingga " +
  "250 patah perkataan.";

export const sampleEssayText =
  "Alam sekitar merupakan anugerah yang tidak ternilai harganya. Namun, " +
  "sejak akhir-akhir ini, alam sekitar semakin tercemar akibat sikap " +
  "segelintir masyarakat yang tidak bertanggungjawab. Oleh itu, pelbagai " +
  "langkah perlu diambil untuk menjaga alam sekitar itu.\n\n" +
  "Langkah pertama ialah mengamalkan kitar semula. Sisa seperti plastik, " +
  "kertas dan tin boleh di kitar semula supaya tidak berakhir di tapak " +
  "pelupusan sampah. Amalan ini bukan sahaja mengurangkan pencemaran malah " +
  "menjimatkan sumber semula jadi.\n\n" +
  "Selain itu, kempen kesedaran perlu dijalankan secara berterusan. " +
  "Kerajaan telah pun melaksanakan pelbagai kempen melalui media massa " +
  "untuk mendidik masyarakat-masyarakat tentang kepentingan menjaga alam " +
  "sekitar. Sekolah-sekolah turut memainkan peranan dengan menganjurkan " +
  "aktiviti gotong-royong.\n\n" +
  "Kesimpulannya, menjaga alam sekitar adalah tanggungjawab bersama. " +
  "Setiap individu perlu memainkan peranan masing-masing demi memastikan " +
  "alam sekitar kekal bersih dan lestari untuk generasi akan datang.";

export const sampleResult: HistoryItem["result"] = {
  soalan: {
    bahagian: "A",
    nombor_soalan: 1,
    tugasan_ringkas: "Tulis karangan tentang cara menjaga alam sekitar berdasarkan gambar rajah.",
    isi_wajib: ["Kitar semula", "Kempen kesedaran", "Penguatkuasaan undang-undang"],
    bilangan_perkataan: 215,
    julat_perkataan_diperlukan: "200-250",
  },
  pemarkahan: {
    kriteria: {
      isi_kandungan: {
        markah: 7,
        markah_penuh: 10,
        kekuatan: "Isi dihuraikan dengan jelas dan relevan dengan tajuk.",
        boleh_ditambah_baik: [
          "Tambah lebih banyak contoh konkrit",
          "Kaitkan isi dengan situasi semasa",
        ],
      },
      bahasa: {
        markah: 6,
        markah_penuh: 10,
        kekuatan: "Struktur ayat majmuk digunakan dengan baik.",
        boleh_ditambah_baik: [
          "Kurangkan kesalahan ejaan",
          "Perbaiki penggunaan kata hubung",
        ],
      },
      gaya_penulisan: {
        markah: 7,
        markah_penuh: 10,
        kekuatan: "Nada penulisan sesuai dan formal.",
        boleh_ditambah_baik: ["Gunakan lebih banyak peribahasa"],
      },
      format_struktur: {
        markah: 8,
        markah_penuh: 10,
        kekuatan: "Perenggan disusun dengan kemas mengikut format karangan.",
        boleh_ditambah_baik: [],
      },
    },
    isi_wajib_dipenuhi: [
      { isi: "Kitar semula", dipenuhi: true, nota: "Dibincangkan dalam perenggan 2." },
      { isi: "Kempen kesedaran", dipenuhi: true, nota: "Dibincangkan dalam perenggan 3." },
      {
        isi: "Penguatkuasaan undang-undang",
        dipenuhi: false,
        nota: "Tidak disentuh dalam karangan.",
      },
    ],
    gerbang_cemerlang: {
      bilangan_kesalahan_bahasa: 4,
      tahap_kosa_kata: "umum",
      layak_cemerlang: false,
      had_markah_peratus: 0.8,
      penerangan:
        "Terdapat 4 kesalahan bahasa dan kosa kata pada tahap umum, jadi markah dihadkan kepada 80%.",
    },
    jumlah_kriteria: 28,
    jumlah_kriteria_penuh: 40,
    markah_berskala: 21,
    markah_akhir: 17,
    markah_penuh: 30,
    band_prestasi: "Sederhana",
  },
  kesalahan_ejaan: [
    {
      kesalahan: "menjaga alam sekitar itu",
      pembetulan: "menjaga alam sekitar",
      konteks: "Oleh itu, pelbagai langkah perlu diambil untuk menjaga alam sekitar itu.",
      penerangan_ringkas: "Kata 'itu' berlebihan dan tidak diperlukan di sini.",
    },
    {
      kesalahan: "di kitar semula",
      pembetulan: "dikitar semula",
      konteks: "Sisa seperti plastik, kertas dan tin boleh di kitar semula.",
      penerangan_ringkas: "'Dikitar' ialah kata kerja pasif dan mesti dieja bercantum.",
    },
    {
      kesalahan: "telah pun",
      pembetulan: "telah",
      konteks: "Kerajaan telah pun melaksanakan pelbagai kempen.",
      penerangan_ringkas: "Penggunaan 'telah pun' adalah lewah; 'telah' sahaja sudah memadai.",
    },
    {
      kesalahan: "masyarakat-masyarakat",
      pembetulan: "masyarakat",
      konteks: "...untuk mendidik masyarakat-masyarakat tentang kepentingan...",
      penerangan_ringkas:
        "Kata 'masyarakat' sudah membawa makna jamak; penggandaan tidak diperlukan.",
    },
  ],
  kesalahan_struktur: [
    {
      jenis: "pengenalan_terlalu_pendek",
      lokasi: "Perenggan 1",
      penerangan: "Perenggan pengenalan hanya dua ayat, kurang mengembangkan konteks isu.",
      cadangan: "Tambah satu atau dua ayat latar belakang sebelum masuk ke isi.",
    },
  ],
  idea_tambahan: [
    {
      jenis: "peribahasa_ungkapan",
      cadangan: '"Sedikit-sedikit, lama-lama menjadi bukit"',
      kegunaan:
        "Sesuai digunakan di perenggan penutup untuk menekankan kesan usaha kecil yang berterusan.",
    },
    {
      jenis: "fakta_data",
      cadangan: "Malaysia menghasilkan kira-kira 38,000 tan sisa pepejal sehari.",
      kegunaan:
        "Boleh digunakan di perenggan isi untuk mengukuhkan hujah tentang kepentingan kitar semula.",
    },
    {
      jenis: "contoh_konkrit",
      cadangan: "Program 'Kitar Semula @ Sekolah' anjuran Kementerian Pendidikan.",
      kegunaan:
        "Contoh konkrit untuk menyokong isi tentang kempen kesedaran di peringkat sekolah.",
    },
  ],
  langkah_seterusnya: [
    "Semak dan kurangkan pengulangan kata dalam ayat.",
    "Sertakan isi ketiga (penguatkuasaan undang-undang) yang tertinggal.",
    "Perkayakan kosa kata dengan menggunakan sinonim yang lebih tepat.",
    "Tambah satu peribahasa di perenggan penutup.",
  ],
};

export function buildSampleHistoryItem(): HistoryItem {
  return {
    id: `sample-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    createdAt: new Date().toISOString(),
    questionText: sampleQuestionText,
    essayText: sampleEssayText,
    result: sampleResult,
  };
}
