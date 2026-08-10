import { HistoryItem } from "../services/historyStorage";

// Fixed test fixture -- lets you preview Results/History UI changes without
// spending real Claude API tokens on every iteration. Dev-only, see
// SettingsScreen's "Developer" section.
//
// This is a real SPM Bahagian A stimulus question (petikan + infografik +
// carta batang on road accidents) with a real handwritten student essay,
// transcribed by hand for this fixture -- not run through the actual OCR/
// grading API. The grading result below is hand-authored to be plausible
// and pedagogically realistic, not a verified real grade.

export const sampleQuestionText =
  "Petikan dan grafik di bawah menunjukkan maklumat berkaitan dengan " +
  "kemalangan jalan raya di Malaysia. Berdasarkan maklumat tersebut, " +
  "nyatakan punca/faktor kemalangan jalan raya di Malaysia. " +
  "Panjang huraian anda hendaklah antara 150 hingga 200 patah perkataan.\n\n" +
  "Petikan: \"Satu kematian akibat kemalangan jalan raya bagi setiap 84 " +
  "minit — KUALA LUMPUR: Kemalangan jalan raya antara cabaran sukar yang " +
  "perlu ditangani oleh negara ini yang merekodkan purata 17 kematian " +
  "saban hari dengan kebanyakannya membabitkan penunggang dan pembonceng " +
  "motosikal. Malah, media baru-baru ini melaporkan negara mencatatkan " +
  "satu kematian akibat nahas jalan raya bagi setiap 84 minit. Menurut " +
  "Ketua Penolong Pengarah Jabatan Siasatan dan Penguatkuasaan Trafik " +
  "Bukit Aman, Superintendan Dr. Bakri Zainal Abidin, kira-kira 12 " +
  "kemalangan maut dilaporkan setiap hari pada peringkat awal penularan " +
  "pandemik COVID-19, berbanding 17 kes pada 2019.\"\n\n" +
  "Grafik 1 (infografik): \"Bahaya Penggunaan Telefon Bimbit Semasa " +
  "Memandu — Beri tumpuan pada pemanduan dan jangan menggunakan telefon " +
  "bimbit semasa memandu.\"\n\n" +
  "Grafik 2 (carta batang): \"Kematian dan Kecederaan Nahas Jalan Raya " +
  "Akibat Kerosakan Jalan Raya\", 2014-2018, mengikut kategori Maut / " +
  "Parah / Cedera Ringan. Carta menunjukkan angka kematian tertinggi " +
  "pada 2015 (melebihi 100 kes), dengan trend menurun pada tahun-tahun " +
  "berikutnya (2016-2018).";

export const sampleEssayText =
  "Pada hari ini, isu kemalangan jalan raya selalu diperkatakan. Hal ini " +
  "diperkatakan demikian kerana kemalangan jalan raya antara cabaran " +
  "sukar yang perlu ditangani oleh negara ini yang merekodkan purata 17 " +
  "kematian saban hari dengan kebanyakannya membabitkan penunggang dan " +
  "pemboncing motosikal. Persoalannya, mengapakah isu sedemikian sering " +
  "menjadi buah mulut masyarakat? Oleh itu, marilah kita membincangkan " +
  "faktor dan kesan kemalangan jalan raya di Malaysia.\n\n" +
  "Sesungguhnya, faktor pertama kemalangan jalan raya merupakan " +
  "penggunaan telefon bimbit semasa memandu. Hal ini demikian kerana " +
  "masyarakat menghiraukan telefon bimbit semasa memandu. Sebagai " +
  "contoh, mereka menerima mesej atau panggilan telefon semasa " +
  "pemanduan tanpa menghiraukan kenderaan lain di hadapan. Kita " +
  "haruslah memberhentikan kenderaan semasa pemanduan berjalan lebih " +
  "baik menerima sebarang mesej atau panggilan agar nyawa sendiri " +
  "mahupun pengguna jalan raya tidak terkorban. Oleh itu, kita dapat " +
  "mewujudkan masyarakat yang bersikap berhati-hati semasa memandu.\n\n" +
  "Sesungguhnya, kesan kemalangan jalan raya ialah kerosakan jalan raya " +
  "yang mengakibatkan kematian dan kecederaan pengguna jalan raya. Hal " +
  "ini demikian kerana menurut sumber data Jabatan Siasatan dan " +
  "Penguatkuasaan Trafik Bukit Aman, pada tahun 2015 seramai lebih 100 " +
  "orang maut akibat kerosakan jalan raya, angka yang paling tinggi. " +
  "Seterusnya, pada tahun 2016, 2017 dan 2018 menunjukkan kadar " +
  "penurunan angka maut akibat kerosakan jalan raya. Kesan daripada " +
  "kesedaran yang timbul untuk menghargai nyawa orang lain, kita dapat " +
  "mewujudkan masyarakat yang aman, umpama bagai cendawan tumbuh " +
  "selepas hujan.\n\n" +
  "Kesimpulannya, semua pihak mestilah bekerjasama mengatasi isu ini. " +
  "Jika tidak, kita akan dipandang rendah oleh negara lain. Semoga kita " +
  "dapat melahirkan masyarakat yang gemilang. Namun begitu, bak kata " +
  "peribahasa, melentur buluh biarlah dari rebungnya.";

export const sampleResult: HistoryItem["result"] = {
  soalan: {
    bahagian: "A",
    nombor_soalan: 1,
    tajuk_ringkas: "Faktor Kemalangan Jalan Raya",
    tugasan_ringkas:
      "Nyatakan dan huraikan punca/faktor kemalangan jalan raya di Malaysia berdasarkan petikan dan grafik.",
    isi_wajib: [],
    bilangan_perkataan: 253,
    julat_perkataan_diperlukan: "150-200",
  },
  pemarkahan: {
    kriteria: {
      isi_kandungan: {
        markah: 4,
        markah_penuh: 10,
        kekuatan: ["Faktor telefon bimbit dihuraikan dengan jelas dan disokong data daripada grafik."],
        boleh_ditambah_baik: [
          {
            fokus: "Ketepatan Tugasan",
            cadangan:
              "Perenggan ketiga menghuraikan kesan, bukan punca/faktor seperti diminta ketepatan tugasan soalan.",
          },
          {
            fokus: "Kesinambungan Isi",
            cadangan: "Perbaiki kesinambungan isi — 'faktor pertama' disebut tetapi 'faktor kedua' tidak pernah muncul.",
          },
        ],
      },
      bahasa: {
        markah: 5,
        markah_penuh: 10,
        kekuatan: [
          "Ayat majmuk digunakan dengan yakin sepanjang esei.",
          "Penanda wacana seperti 'Sesungguhnya' digunakan dengan konsisten.",
        ],
        boleh_ditambah_baik: [
          {
            fokus: "Ejaan",
            cadangan: "Semak semula ejaan seperti 'pemboncing' yang sepatutnya 'pembonceng'.",
          },
          {
            fokus: "Pilihan Kata",
            cadangan: "Pastikan pilihan kata seperti 'menghiraukan' membawa maksud yang tepat.",
          },
          {
            fokus: "Tatabahasa",
            cadangan: "Pastikan tatabahasa lengkap, contohnya kata sendi 'untuk' selepas 'bekerjasama'.",
          },
        ],
      },
      gaya_penulisan: {
        markah: 5,
        markah_penuh: 10,
        kekuatan: ["Nada penulisan sesuai dan formal, dengan peribahasa di bahagian penutup."],
        boleh_ditambah_baik: [
          {
            fokus: "Kepelbagaian Kata",
            cadangan: "Elakkan pengulangan 'jalan raya' — kepelbagaian kata menjadikan tulisan lebih menarik.",
          },
          {
            fokus: "Penanda Wacana",
            cadangan: "Penanda wacana 'Sesungguhnya' dibuka dua kali berturut-turut — cuba 'Selain itu' pula.",
          },
        ],
      },
      format_struktur: {
        markah: 7,
        markah_penuh: 10,
        kekuatan: ["Karangan mempunyai pengenalan, isi dan kesimpulan yang jelas mengikut format."],
        boleh_ditambah_baik: [
          {
            fokus: "Pengenalan",
            cadangan: "Pengenalan boleh dikembangkan dengan latar belakang ringkas sebelum masuk ke isi.",
          },
        ],
      },
    },
    isi_wajib_dipenuhi: [],
    gerbang_cemerlang: {
      bilangan_kesalahan_bahasa: 4,
      tahap_kosa_kata: "umum",
      layak_cemerlang: false,
      had_markah_peratus: 0.8,
      penerangan: "4 kesalahan bahasa, kosa kata tahap umum; markah dihadkan pada 80%.",
    },
    jumlah_kriteria: 21,
    jumlah_kriteria_penuh: 40,
    markah_berskala: 16,
    markah_akhir: 16,
    markah_penuh: 30,
    band_prestasi: "Lemah",
  },
  kesalahan_ejaan: [
    {
      kesalahan: "pemboncing motosikal",
      pembetulan: "pembonceng motosikal",
      konteks: "...membabitkan penunggang dan pemboncing motosikal.",
      penerangan_ringkas: "Ejaan yang betul ialah 'pembonceng', bukan 'pemboncing'.",
    },
    {
      kesalahan: "menghiraukan telefon bimbit",
      pembetulan: "menggunakan telefon bimbit",
      konteks: "Hal ini demikian kerana masyarakat menghiraukan telefon bimbit semasa memandu.",
      penerangan_ringkas: "'Menghiraukan' bermaksud memberi perhatian — maksud sebenar di sini ialah 'menggunakan'.",
    },
    {
      kesalahan: "antara cabaran sukar",
      pembetulan: "antara cabaran-cabaran sukar",
      konteks: "...kemalangan jalan raya antara cabaran sukar yang perlu ditangani oleh negara ini...",
      penerangan_ringkas: "'Antara' memerlukan kata nama jamak; 'cabaran' perlu digandakan.",
    },
    {
      kesalahan: "bekerjasama mengatasi isu ini",
      pembetulan: "bekerjasama untuk mengatasi isu ini",
      konteks: "...semua pihak mestilah bekerjasama mengatasi isu ini.",
      penerangan_ringkas: "Kata sendi 'untuk' tertinggal selepas 'bekerjasama'.",
    },
  ],
  kesalahan_struktur: [
    {
      jenis: "ayat_tidak_jelas",
      lokasi: "Perenggan 2",
      konteks:
        "Kita haruslah memberhentikan kenderaan semasa pemanduan berjalan lebih baik menerima sebarang mesej atau panggilan agar nyawa sendiri mahupun pengguna jalan raya tidak terkorban.",
      penerangan: "Ayat ini terlalu panjang dan strukturnya tidak jelas.",
      cadangan: "Pecahkan kepada dua ayat pendek dan mudah difahami.",
    },
    {
      jenis: "pengulangan_perkataan",
      lokasi: "Perenggan 1",
      konteks: "selalu diperkatakan. Hal ini diperkatakan demikian",
      penerangan: "Perkataan 'diperkatakan' digunakan dua kali berturut-turut di awal esei.",
      cadangan: "Gunakan sinonim seperti 'dibincangkan' pada salah satu ayat.",
    },
    {
      jenis: "ayat_tergantung",
      lokasi: "Perenggan 3",
      konteks:
        "Kesan daripada kesedaran yang timbul untuk menghargai nyawa orang lain, kita dapat mewujudkan masyarakat yang aman",
      penerangan: "Ayat ini tergantung tanpa kata hubung yang jelas antara dua klausa.",
      cadangan: "Gunakan kata hubung seperti 'menyebabkan' untuk menyambung dua klausa.",
    },
    {
      jenis: "peribahasa_tidak_sesuai_konteks",
      lokasi: "Perenggan 3",
      konteks: "kita dapat mewujudkan masyarakat yang aman, umpama bagai cendawan tumbuh selepas hujan.",
      penerangan: "Peribahasa ini bermaksud 'berlaku dengan pantas dan banyak', bukan 'aman'.",
      cadangan: "Gunakan ungkapan yang tepat seperti 'aman makmur' sebagai ganti.",
    },
    {
      jenis: "melebihi_had_perkataan",
      lokasi: "Keseluruhan",
      konteks: "",
      penerangan: "Esei melebihi had 200 patah perkataan (253 patah perkataan ditulis).",
      cadangan: "Padatkan huraian isi supaya kekal dalam julat 150-200 patah perkataan.",
    },
  ],
  kosa_kata_cadangan: [
    {
      asal: "sukar",
      cadangan: "mencabar",
      konteks: "...kemalangan jalan raya antara cabaran sukar yang perlu ditangani...",
    },
    {
      asal: "menghargai",
      cadangan: "menghayati",
      konteks: "Kesan daripada kesedaran yang timbul untuk menghargai nyawa orang lain...",
    },
    {
      asal: "aman",
      cadangan: "sejahtera",
      konteks: "...kita dapat mewujudkan masyarakat yang aman, umpama bagai cendawan tumbuh selepas hujan.",
    },
    {
      asal: "isu",
      cadangan: "persoalan",
      konteks: "Pada hari ini, isu kemalangan jalan raya selalu diperkatakan.",
    },
    {
      asal: "semua",
      cadangan: "seluruh",
      konteks: "Kesimpulannya, semua pihak mestilah bekerjasama mengatasi isu ini.",
    },
    {
      asal: "berhati-hati",
      cadangan: "berwaspada",
      konteks: "...kita dapat mewujudkan masyarakat yang bersikap berhati-hati semasa memandu.",
    },
  ],
  peribahasa_cadangan: [
    {
      konteks: "faktor pertama kemalangan jalan raya merupakan penggunaan telefon bimbit semasa memandu.",
      cadangan: "Sedia payung sebelum hujan",
      penerangan: "Sesuai untuk menegaskan langkah pencegahan sebelum kemalangan berlaku.",
    },
    {
      konteks: "Persoalannya, mengapakah isu sedemikian sering menjadi buah mulut masyarakat?",
      cadangan: "Mencegah lebih baik daripada mengubati",
      penerangan: "Sesuai untuk menekankan kepentingan mengelakkan kemalangan jalan raya.",
    },
    {
      konteks: "Kesimpulannya, semua pihak mestilah bekerjasama mengatasi isu ini.",
      cadangan: "Bulat air kerana pembetung, bulat manusia kerana muafakat",
      penerangan: "Sesuai untuk menegaskan kerjasama semua pihak menangani isu ini.",
    },
  ],
  idea_tambahan: [
    {
      jenis: "fakta_data",
      cadangan: "Statistik PDRM menunjukkan motosikal mencatat kadar kematian tertinggi berbanding kenderaan lain.",
      kegunaan: "Kukuhkan isi tentang penunggang motosikal sebagai golongan paling terjejas.",
    },
    {
      jenis: "isi_hujah_tambahan",
      cadangan: "Kekurangan penguatkuasaan undang-undang trafik turut menyumbang kepada kemalangan jalan raya.",
      kegunaan: "Boleh dijadikan isi ketiga untuk melengkapkan perbincangan faktor.",
    },
    {
      jenis: "peribahasa_ungkapan",
      cadangan: "'Sesal dahulu pendapatan, sesal kemudian tiada gunanya'",
      kegunaan: "Sesuai untuk perenggan penutup, menegaskan sikap berhati-hati semasa memandu.",
    },
  ],
  langkah_seterusnya: [
    "Baca soalan dengan teliti — ini hanya meminta punca/faktor, bukan kesan.",
    "Semak ejaan dan tatabahasa asas seperti 'pembonceng' dan kata sendi selepas 'bekerjasama'.",
    "Pastikan pilihan kata dan peribahasa membawa maksud yang tepat.",
    "Perbaiki ayat yang tergantung atau tidak jelas strukturnya.",
    "Padatkan huraian supaya kekal dalam julat 150-200 patah perkataan.",
  ],
};

export function buildSampleHistoryItem(): HistoryItem {
  return {
    id: `sample-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    createdAt: new Date().toISOString(),
    subject: "bm",
    questionText: sampleQuestionText,
    essayText: sampleEssayText,
    result: sampleResult,
  };
}

// --- English fixture (Paper 2, Part 3 -- Extended Writing, Section C) ------
//
// Same purpose as the BM fixture above: preview Results/History UI changes
// without spending real API tokens. Deliberately not a flawless essay --
// it carries a couple of genuine spelling/grammar slips and a run-on
// sentence so the Weaknesses and Suggestions tabs have real content to
// show, not just an empty state.

export const sampleQuestionTextEnglish =
  "Write a story for your school's English magazine.\n\n" +
  "Your story must include:\n" +
  "- an argument between two close friends\n" +
  "- how the friendship was repaired\n\n" +
  "Write between 200 and 250 words.";

export const sampleEssayTextEnglish =
  "The classroom fell silent the moment Mei Ling snapped at her best friend, Aisyah, in front of everyone. " +
  "\"You never think before you speak!\" she shouted, still stinging from a joke Aisyah had made about her " +
  "failed science project. Aisyah's face turned red with embarassment, and without another word, she gathered " +
  "her books and walked away.\n\n" +
  "For the next two weeks, the two girls who use to share every secret barely exchanged a glance. Mei Ling " +
  "told herself she was right to be angry, yet every time she saw Aisyah eating lunch alone, a heavy feeling " +
  "settled in her chest. She missed their inside jokes and the way Aisyah always knew exactly what to say " +
  "whenever she felt overwhelmed.\n\n" +
  "One rainy afternoon, Mei Ling found a folded note tucked inside her locker. It was from Aisyah, apologising " +
  "sincerely and admitting that her joke had been thoughtless. She didn't expect it, and overwhelmed with " +
  "relief, Mei Ling rushed to find her, and the two friends finally spoke honestly about how much the silence " +
  "had hurt them both.\n\n" +
  "By the end of that conversation, they had not only made up but had also promised to talk things through " +
  "instead of storming off whenever they disagreed. Their friendship, tested by a single careless remark, " +
  "grew stronger because they had finally learned the value of listening before reacting.";

export const sampleResultEnglish: HistoryItem["result"] = {
  question: {
    section: "Part 3",
    question_number: 4,
    genre: "story",
    short_title: "The Silence Between Us",
    task_summary: "Write a story for your school's English magazine.",
    required_points: ["An argument between two close friends", "How the friendship was repaired"],
    word_count: 224,
    required_word_range: "200-250",
  },
  scoring: {
    criteria: {
      content: {
        score: 5,
        max_score: 5,
        strengths: [
          "Both required points -- the argument and how the friendship was repaired -- are covered in full, specific detail.",
        ],
        areas_for_improvement: [],
      },
      communicative_achievement: {
        score: 4,
        max_score: 5,
        strengths: [
          "A steady narrative voice with dialogue (\"You never think before you speak!\") holds the reader's attention like a real magazine story.",
        ],
        areas_for_improvement: [
          {
            focus: "Pacing",
            suggestion:
              "Pacing the reconciliation over a slightly longer moment would feel more true to life than resolving it in one sentence.",
          },
        ],
      },
      organisation: {
        score: 4,
        max_score: 5,
        strengths: [
          "Each paragraph covers one clear stage of the story, linked with devices like \"For the next two weeks\" and \"By the end of that conversation.\"",
        ],
        areas_for_improvement: [
          {
            focus: "Run-on sentence",
            suggestion:
              "The Run-on sentence closing paragraph 3 joins three ideas with \"and\" -- split it into two shorter sentences for clarity.",
          },
        ],
      },
      language: {
        score: 4,
        max_score: 5,
        strengths: [
          "Varied vocabulary (\"overwhelmed,\" \"sincerely,\" \"thoughtless\") is used appropriately throughout.",
        ],
        areas_for_improvement: [
          {
            focus: "Contractions",
            suggestion: "Avoid Contractions such as \"didn't\" in this formal writing task -- write \"did not\" instead.",
          },
        ],
      },
    },
    total_criteria_score: 17,
    total_criteria_max: 20,
    scaled_score: 17,
    final_score: 17,
    full_marks: 20,
    performance_band: "Excellent",
  },
  spelling_errors: [
    {
      mistake: "embarassment",
      correction: "embarrassment",
      context: "Aisyah's face turned red with embarassment, and without another word, she gathered her books and walked away.",
      brief_explanation: "\"Embarrassment\" has a double r and a double s -- a common misspelling drops one of each.",
    },
    {
      mistake: "use to share",
      correction: "used to share",
      context: "the two girls who use to share every secret barely exchanged a glance.",
      brief_explanation: "The past-habit form is \"used to,\" not \"use to\" -- the d is easy to drop in speech but must appear in writing.",
    },
  ],
  structural_errors: [
    {
      type: "run_on_sentence",
      location: "Paragraph 3",
      context:
        "She didn't expect it, and overwhelmed with relief, Mei Ling rushed to find her, and the two friends finally spoke honestly about how much the silence had hurt them both.",
      explanation: "Three separate ideas are joined with \"and,\" making the sentence hard to follow.",
      suggestion: "Split into two sentences: one for the surprise, one for the reconciliation.",
    },
    {
      type: "informal_register",
      location: "Paragraph 3",
      context: "She didn't expect it",
      explanation: "Contractions like \"didn't\" read as informal for this writing task.",
      suggestion: "Spell out \"did not\" instead of using the contraction.",
    },
  ],
  vocabulary_suggestions: [
    {
      original: "silent",
      suggestion: "hushed",
      context: "The classroom fell silent the moment Mei Ling snapped at her best friend, Aisyah, in front of everyone.",
    },
    {
      original: "heavy feeling",
      suggestion: "a weight",
      context: "a heavy feeling settled in her chest.",
    },
    {
      original: "found",
      suggestion: "discovered",
      context: "One rainy afternoon, Mei Ling found a folded note tucked inside her locker.",
    },
    {
      original: "rushed",
      suggestion: "hurried",
      context: "Mei Ling rushed to find her, and the two friends finally spoke honestly about how much the silence had hurt them both.",
    },
    {
      original: "careless remark",
      suggestion: "thoughtless comment",
      context: "Their friendship, tested by a single careless remark, grew stronger because they had finally learned the value of listening before reacting.",
    },
  ],
  idiom_suggestions: [
    {
      context: "For the next two weeks, the two girls who use to share every secret barely exchanged a glance.",
      idiom: "gave each other the cold shoulder",
      meaning: "A fixed expression for deliberately ignoring someone -- captures the girls' silent standoff well.",
      usage_example: "For the next two weeks, the two girls gave each other the cold shoulder.",
    },
    {
      context: "Mei Ling rushed to find her, and the two friends finally spoke honestly about how much the silence had hurt them both.",
      idiom: "cleared the air",
      meaning: "Means resolving a misunderstanding through honest conversation -- fits this reconciliation moment.",
      usage_example: "Mei Ling rushed to find her, and the two friends finally cleared the air.",
    },
  ],
  additional_ideas: [
    {
      type: "concrete_example",
      suggestion: "Describing a specific inside joke the girls used to share, like a nickname only they used.",
      usage: "Makes their friendship feel more vivid before the argument, raising the stakes of the falling-out.",
    },
    {
      type: "additional_argument",
      suggestion: "Adding a moment where a mutual friend tries and fails to get them talking again.",
      usage: "Shows the tension affecting people beyond the two girls, deepening the story's emotional weight.",
    },
    {
      type: "notable_quote",
      suggestion: "Ending with a line the girls agree on together, like \"Friends who fight and stay are friends who last.\"",
      usage: "Gives the story a memorable closing line that reinforces its theme.",
    },
  ],
  next_steps: [
    "Watch for contractions like \"didn't\" -- spell them out in formal writing tasks.",
    "Read long sentences aloud; if you need a breath partway through, it's probably two sentences.",
    "Double-check double letters in words like \"embarrassment\" -- they're a common slip.",
    "Keep leaning into dialogue and sensory detail -- it's already a strength of your writing.",
  ],
};

export function buildSampleHistoryItemEnglish(): HistoryItem {
  return {
    id: `sample-en-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    createdAt: new Date().toISOString(),
    subject: "english",
    questionText: sampleQuestionTextEnglish,
    essayText: sampleEssayTextEnglish,
    result: sampleResultEnglish,
  };
}
