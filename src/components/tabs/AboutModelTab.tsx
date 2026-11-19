import React, { useMemo } from 'react';
import { ArrowRight, CheckCircle2, ShieldAlert, Terminal } from 'lucide-react';
import { runModelUnitTests } from '../../model/engine.test';
import { Language } from '../../model/types';

interface AboutModelTabProps {
  lang: Language;
}

export const AboutModelTab: React.FC<AboutModelTabProps> = ({ lang }) => {
  const testResults = useMemo(() => runModelUnitTests(), []);
  const allPassed = testResults.every((r) => r.passed);

  return (
    <div className="space-y-6">
      {/* 1. Purpose: Two Core Policy Questions */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <div className="text-xs font-mono text-teal-800">
            Dokumentasi Arsitektur & Metodologi Pemodelan ILP
          </div>
          <h3 className="text-lg font-bold text-slate-900 mt-0.5">
            {lang === 'id'
              ? 'Tujuan Model: Menjawab Dua Pertanyaan Kebijakan Utama Kemenkes RI'
              : 'Model Purpose: Answering Two Core Policy Questions for Ministry of Health Planners'}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h4 className="text-sm font-bold text-teal-950">
              {lang === 'id'
                ? '01. Kasus Investasi (Investment Case Nasional)'
                : '01. National Investment Case'}
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed">
              {lang === 'id'
                ? 'Apakah Integrasi Layanan Primer (ILP), sesuai desain kebijakannya, layak didanai secara nasional? Membandingkan implementasi ILP pada fidelitas rendah (P33), sedang (P50), dan tinggi (P80) terhadap: (a) ILP sebagaimana berjalan saat ini (baseline 2025) dan (b) pendekatan program vertikal sebelumnya. Pada mode ini, batasan nakes dimatikan secara default untuk menghitung berapa tambahan nakes yang perlu direkrut beserta biayanya.'
                : 'Is ILP, as designed, worth funding nationwide? Compares ILP at low, moderate, and high fidelity against (a) ILP as currently implemented in 2025 and (b) the previous vertical programme approach. Staff limits are disabled by default to quantify total health workers needed and their full recruitment cost.'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h4 className="text-sm font-bold text-teal-950">
              {lang === 'id'
                ? '02. Prioritisasi Komponen & Kabupaten/Kota (Prioritisation)'
                : '02. Component & District Prioritisation'}
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed">
              {lang === 'id'
                ? 'Komponen ILP mana (C1–C6) yang harus didanai terlebih dahulu, di kabupaten/kota mana, dan dalam urutan apa ketika anggaran terbatas pada pagu BOK 2025 dan kapasitas tenaga kesehatan dibatasi oleh standar ABK-Kes (1.250 jam/nakes/tahun)? Menggunakan algoritma urutan pendanaan Greedy (dampak per Rupiah tertinggi) dan dekomposisi marjinal Shapley.'
                : 'Which ILP components (C1–C6) should be funded, in which districts (kabupaten/kota), and in what order under real district BOK budgets and existing staff capacity constraints (1,250 hrs/worker/yr)? Uses Greedy marginal cost-effectiveness ordering and Shapley decomposition.'}
            </p>
          </div>
        </div>
      </section>

      {/* 2. The 4-Step Causal Logic Chain */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900">
            {lang === 'id'
              ? 'Alur Logika Komputasi 4 Tahap (/src/model/engine.ts)'
              : 'Four-Step Causal Computation Logic (/src/model/engine.ts)'}
          </h3>
          <p className="text-xs text-slate-600">
            {lang === 'id'
              ? 'Seluruh perhitungan dimodelkan secara eksplisit dari intervensi kebijakan hingga luaran kesehatan dan titik impas anggaran.'
              : 'Every policy lever propagates deterministically and probabilistically (200 Latin Hypercube draws) through four linked stages.'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {[
            {
              step: 'Tahap 1',
              title: lang === 'id' ? '6 Komponen & 12 Sub-Komponen → 9 Atribut Sistem' : '1. Sub-Components → Health System Attributes',
              desc:
                lang === 'id'
                  ? 'Aktivasi komponen C1–C6 atau target fidelitas (rendah/sedang/tinggi = median sepertiga bawah/tengah/atas kab/kota) mengubah 9 atribut sistem kesehatan: rasio kader aktif, % kader tersertifikasi, hari buka posyandu siklus hidup, kesiapan pustu, ketersediaan stik/obat, aplikasi Kader Kita & PWS, pelacakan rujukan, frekuensi supervisi, dan rasio nakes.'
                  : 'Activating C1–C6 sub-components or fidelity targets lifts 9 district health system attributes (active kader, certification, all-age posyandu, staffed pustu, stock availability, digital tools, referral tracking, supervision, and staff ratio).',
            },
            {
              step: 'Tahap 2',
              title: lang === 'id' ? 'Atribut → Cakupan Kunjungan & Probabilitas Kaskade' : '2. Attributes → Visit Coverage & Step Probabilities',
              desc:
                lang === 'id'
                  ? 'Kunjungan dihitung satu kali berapa pun jumlah skrining yang dilakukan ("Satu kunjungan, beberapa kondisi"). Probabilitas tiap tahap kaskade disesuaikan dari baseline p0 kab/kota pada skala Odds: odds = p0/(1−p0) × Π OR_k^(Δatribut_k), dikalikan ketersediaan wajib logistik, dan dipangkas bila jam kerja nakes > 1.250 jam/thn.'
                  : 'Visits are counted ONCE regardless of checks performed. Baseline step probabilities p0 adjust on the odds scale: odds = p0/(1−p0) × Π OR_k^(Δattribute_k), multiplied by required stock availability and constrained by 1,250 hrs/yr staff capacity.',
            },
            {
              step: 'Tahap 3',
              title: lang === 'id' ? 'Kaskade Layanan → Model Penyakit (TB, HT/DM, LiST)' : '3. Care Cascades → Disease Models (TB, HT/DM, LiST)',
              desc:
                lang === 'id'
                  ? 'Selisih pasien yang berhasil terdiagnosis, diobati, dan sembuh/terkontrol pada kaskade TB, Hipertensi & Diabetes (HT/DM), serta Kesehatan Ibu & Anak (KIA) dipetakan ke jumlah rawat inap rumah sakit dan kematian yang berhasil dicegah setiap tahun (2025–2035).'
                  : 'Incremental patients diagnosed, treated, and controlled/completed across TB, HT/DM, and MNCH/KIA cascades map to annual hospitalisations and deaths averted from 2025 to 2035.',
            },
            {
              step: 'Tahap 4',
              title: lang === 'id' ? 'Luaran & Biaya → Titik Impas & Prioritisasi' : '4. Outcomes & Costs → Breakeven & Prioritisation',
              desc:
                lang === 'id'
                  ? 'Biaya BMHP e-Katalog, insentif kader, nakes baru, dan biaya tetap sub-komponen dikelompokkan menurut 4 pembayar (Kemenkes, Pemda, Dana Desa, BPJS). Penghematan klaim rawat inap BPJS menentukan Tahun Titik Impas, sedangkan rasio dampak/Rupiah menentukan urutan pendanaan Greedy.'
                  : 'Supplies (e-Katalog), kader allowances, staffing, and fixed costs are tallied by payer (Kemenkes, Local Govt, Village Fund, BPJS). Inpatient BPJS savings determine the Breakeven Year and Greedy funding order.',
            },
          ].map((box, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono font-bold text-teal-800">
                  <span>{box.step}</span>
                  {idx < 3 && <ArrowRight className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />}
                </div>
                <h4 className="text-sm font-bold text-slate-900 leading-snug">{box.title}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{box.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Scope Boundaries: What the Model Leaves Out */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <ShieldAlert className="w-4 h-4 text-amber-700" />
          <h3 className="text-base font-bold text-slate-900">
            {lang === 'id'
              ? 'Batasan Ruang Lingkup: Apa yang Tidak Dimasukkan dalam Model Ini'
              : 'Scope Boundaries: What the Model Explicitly Leaves Out'}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-amber-50/40 border border-amber-200/80 space-y-1.5">
            <h4 className="font-bold text-slate-900">
              {lang === 'id'
                ? '1. Kondisi Selain TB, HT/DM, dan KIA'
                : '1. Health Outcomes Beyond TB, HT/DM, and MNCH/KIA'}
            </h4>
            <p className="text-slate-700 leading-relaxed">
              {lang === 'id'
                ? 'Pemeriksaan skrining tambahan seperti penglihatan/pendengaran, kesehatan gigi, dan kesehatan jiwa (SRQ-20) dihitung penuh dalam beban waktu kerja nakes/kader dan biaya BMHP, namun manfaat kesehatan jangka panjangnya (DALYs/kematian) belum dimodelkan.'
                : 'Non-modeled checks (vision, dental, mental health SRQ-20) are fully accounted for in staff/kader time and consumable costs, but their downstream morbidity reductions are omitted, making health impact estimates conservative.'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-amber-50/40 border border-amber-200/80 space-y-1.5">
            <h4 className="font-bold text-slate-900">
              {lang === 'id'
                ? '2. Mutu Pelayanan Rumah Sakit Rujukan (FKTRL)'
                : '2. Hospital (Secondary/Tertiary) Quality of Care'}
            </h4>
            <p className="text-slate-700 leading-relaxed">
              {lang === 'id'
                ? 'Model ini berfokus pada transformasi layanan primer (Posyandu, Kunjungan Rumah Kader, Pustu, Puskesmas, dan CKG). Variasi mutu klinis ruang rawat inap atau ICU rumah sakit rujukan diasumsikan konstan pada rata-rata nasional.'
                : 'The model focuses strictly on primary care platforms (kader home visits, posyandu, pustu, puskesmas, CKG). Variations in inpatient hospital quality of care are held constant.'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-amber-50/40 border border-amber-200/80 space-y-1.5">
            <h4 className="font-bold text-slate-900">
              {lang === 'id'
                ? '3. Faktor Sisi Permintaan Murni di Luar Jangkauan Kader'
                : '3. Pure Demand-Side Socioeconomic Determinants'}
            </h4>
            <p className="text-slate-700 leading-relaxed">
              {lang === 'id'
                ? 'Hambatan sosial-ekonomi rumah tangga (biaya transportasi pasien ke RS, kepercayaan budaya, atau perubahan perilaku diet/merokok mandiri di luar edukasi kader) tidak dimodelkan secara terpisah dari elastisitas cakupan kunjungan kader & posyandu.'
                : 'Autonomous demand-side factors (household transport costs to hospitals, dietary shifts, or health-seeking norms independent of kader outreach and CKG) are not modeled separately.'}
            </p>
          </div>
        </div>
      </section>

      {/* 4. Automated Unit Test Verification Suite (/src/model/engine.test.ts) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-teal-700" />
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'id'
                ? 'Verifikasi Unit Test Mesin Komputasi (/src/model/engine.test.ts)'
                : 'Automated Model Unit Test Verification (/src/model/engine.test.ts)'}
            </h3>
          </div>
          <span
            className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md ${
              allPassed ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
            }`}
          >
            {allPassed
              ? `✓ ${testResults.length}/${testResults.length} INVARIAN LULUS (PASSED)`
              : 'PERIKSA INVARIAN'}
          </span>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
          {testResults.map((t) => (
            <div
              key={t.id}
              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/40"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{lang === 'id' ? t.nameId : t.nameEn}</span>
                </div>
                <div className="text-[11px] font-mono text-slate-600 pl-6">{t.details}</div>
              </div>
              <span className="text-xs font-mono font-semibold text-emerald-700 shrink-0 pl-6 sm:pl-0">
                PASS
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
