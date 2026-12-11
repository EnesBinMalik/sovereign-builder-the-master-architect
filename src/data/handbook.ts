export interface HandbookEntry {
  id: string;
  code: string;
  titleTr: string;
  titleEn: string;
  summaryTr: string;
  summaryEn: string;
  formula: string;
  ruleTr: string;
  ruleEn: string;
}

export const HANDBOOK_ENTRIES: HandbookEntry[] = [
  {
    id: 'soil_bearing',
    code: '01',
    titleTr: 'Zemin Etüdü ve Taşıma Gücü',
    titleEn: 'Geotechnical Soil Bearing Capacity',
    summaryTr:
      'Her yapı yükü zemine aktarılır. Üstteki bitkisel toprak (120 kPa) taşıyıcı değildir; kil katmanı (210 kPa) orta yük taşır; anakaya (450+ kPa) ağır köprü ve barajlar için zorunludur.',
    summaryEn:
      'Every structural load transfers into the earth. Topsoil (120 kPa) compresses easily; clay strata (210 kPa) supports light frames; bedrock (450+ kPa) is mandatory for dams and towers.',
    formula: 'q_allow = q_ult / FS  (FS ≥ 2.5)',
    ruleTr: 'Kazı derinliğini artırarak temel pabucunu sağlam tabakaya oturtun.',
    ruleEn: 'Excavate through weak topsoil until bearing pressure meets structural demand.',
  },
  {
    id: 'rebar_concrete',
    code: '02',
    titleTr: 'Betonarme Donatı ve Kürlenme (Hidrasyon)',
    titleEn: 'Reinforced Rebar & Concrete Hydration',
    summaryTr:
      'Beton basınçta çok güçlü, çekmede zayıftır. Nervürlü çelik donatı (filiz ve etriyeler) çekme ve kesme kuvvetlerini karşılar. Taze beton döküldükten sonra kimyasal hidrasyonla rengi açılarak mukavemet kazanır.',
    summaryEn:
      'Concrete excels in compression but cracks under tension. Ribbed steel rebar and stirrups resist tensile shear. Fresh wet concrete lightens as hydration reaches 28-day design strength.',
    formula: 'f_ck(t) = f_c28 · exp(s · (1 - √(28/t)))',
    ruleTr: 'Sovereign Builder’da donatı örülmeden beton dökümü fiziksel olarak engellenir.',
    ruleEn: 'Concrete pouring is interlocked until rebar cages are tied in place.',
  },
  {
    id: 'keystone_arch',
    code: '03',
    titleTr: 'Kesme Taş Kemer ve Kilit Taşı (Keystone)',
    titleEn: 'Masonry Arch & Keystone Compression',
    summaryTr:
      'Tarihi Selçuklu ve Anadolu taş kemerleri harçtan ziyade geometriyle ayakta kalır. Kemerin tepe noktasındaki kilit taşı, düşey yükü yan ayaklara basınç olarak aktarır.',
    summaryEn:
      'Traditional stone arches stay standing through pure geometry rather than mortar. The central keystone converts downward gravity into lateral compression along the voussoirs.',
    formula: 'H_thrust = (w · L²) / (8 · h_rise)',
    ruleTr: 'Kemer açıklıklarının altına mutlaka sağlam taş ayak yerleştirin.',
    ruleEn: 'Always anchor arch springings onto solid grounded stone piers.',
  },
  {
    id: 'fem_statics',
    code: '04',
    titleTr: 'Yapısal Statik (FEM) ve Çöküş Mekaniği',
    titleEn: 'Structural Statics (FEM) & Collapse',
    summaryTr:
      'Sonlu Elemanlar Yöntemi (FEM), her kolon ve kirişteki gerilimi (σ / σ_max) hesaplar. Taşıyıcı sürekliliği bozulan veya konsol limiti aşılan elemanlar önce kırmızı gerilim ve çatlak verir, ardından çöker.',
    summaryEn:
      'Finite Element Analysis tracks stress ratios across every column and beam. Unsupported cantilevers or overloaded spans turn crimson, crack, and trigger rigid-body collapse.',
    formula: 'η = (N / A + M · y / I) / f_yd  ≤ 1.0',
    ruleTr: 'Gerilim Haritasını (FEM) açarak sarı/kırmızı yük yoğunluğunu denetleyin.',
    ruleEn: 'Toggle the FEM Stress Heatmap to spot yellow or crimson load concentrations.',
  },
  {
    id: 'steel_welding',
    code: '05',
    titleTr: 'Çelik Konstrüksiyon, I-Profil ve Ark Kaynağı',
    titleEn: 'Steel I-Beams & Arc Welding',
    summaryTr:
      'Çelik I-profiller flanşları sayesinde eğilme momentine karşı minimum ağırlıkla maksimum atalet momenti üretir. Kule vinç sarkaç salınımı durulduğunda cıvata ve ark kaynağıyla rijit düğüm noktası oluşturulur.',
    summaryEn:
      'Steel I-beams maximize moment of inertia for minimal self-weight. Once tower crane cable swing settles, bolted and arc-welded joints form rigid moment connections.',
    formula: 'I_x = (b·h³ - (b-t_w)·(h-2t_f)³) / 12',
    ruleTr: 'Köprü tabliyeleri ve yüksek kulelerde I-profilleri kolon uçlarına hizalayın.',
    ruleEn: 'Align steel I-beams across column nodes in bridges and high-rise frames.',
  },
  {
    id: 'hydro_dam',
    code: '06',
    titleTr: 'Hidroelektrik Kemer Baraj ve Türbin Gücü',
    titleEn: 'Hydroelectric Arch Dam & Head Pressure',
    summaryTr:
      'Su basıncı derinlikle doğrusal artar (P = ρ·g·h). Parabolik kemer barajlar bu dev kuvveti vadi kaya yamaçlarına iletir. Üretilen güç düşü yüksekliği (H) ve debi (Q) ile orantılıdır.',
    summaryEn:
      'Hydrostatic pressure rises linearly with depth (P = ρ·g·h). Parabolic arch dams channel thrust into canyon walls, while turbine output scales with hydraulic head and flow.',
    formula: 'P_elec = η · ρ · g · Q · H  (MW)',
    ruleTr: 'Kapakları kapatmadan önce baraj gövdesini tam genişlikte tamamlayın.',
    ruleEn: 'Complete the full-width arch monolith before closing spillway gates.',
  },
];
