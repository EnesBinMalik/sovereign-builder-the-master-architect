import { CampaignProject } from '../types/simulation';

export const CAMPAIGN_PROJECTS: CampaignProject[] = [
  {
    id: 'stone_manor',
    code: 'PRJ-01',
    titleTr: 'Kırsal Taş Konak ve Su Değirmeni',
    titleEn: 'Rural Stone Manor & Watermill',
    regionTr: 'Anadolu Yaylası — Dere Vadisi',
    regionEn: 'Anatolian Plateau — Creek Valley',
    summaryTr:
      'Metruk ahırı yıkın, zemin etüdü sonrası temel kazıp nervürlü donatı örün. Kesme taş kemerler, zıvana geçme ahşap kirişler ve su kanalıyla değirmeni ayağa kaldırın.',
    summaryEn:
      'Demolish the derelict shed, survey soil strata, excavate foundations with rebar cages, and craft cut-stone keystone arches with mortise timber joinery and water channel.',
    budget: 850000,
    targetElements: 18,
    milestonesTr: [
      'Eski metruk yapıyı yıkım kırıcı ile temizleyin',
      'Zemin sondajı yapıp temel çukurunu kazın',
      'Demir donatı örüp temel betonunu dökün (kürlenmesini bekleyin)',
      'Kesme taş duvarlar, kilit taşı kemer ve ahşap çatı kurun',
      'Deprem testini geçip Baş Mimar: Enes Öztürk kitabesini çakın',
    ],
    milestonesEn: [
      'Demolish the derelict shed and recycle rubble',
      'Run soil survey and excavate foundation trench',
      'Tie rebar cage and pour foundation concrete',
      'Build cut-stone walls, keystone arch, and mortise timber roof',
      'Pass seismic audit and mount the Enes Öztürk brass plaque',
    ],
    blueprintNotesTr:
      'Temel derinliği en az 1.2m olmalıdır. Kemer açıklıklarında kilit taşı (Keystone) yerleştirilmeden üst yüke geçilmemelidir.',
    blueprintNotesEn:
      'Minimum foundation depth 1.2m. Place the central keystone lock before loading stone arch spans.',
  },
  {
    id: 'suspension_bridge',
    code: 'PRJ-02',
    titleTr: 'Boğaz Geçidi Asma Köprüsü',
    titleEn: 'Strait Crossing Suspension Bridge',
    regionTr: 'Derin Kanyon — Çift Yaka',
    regionEn: 'Deep Canyon — Twin Cliffs',
    summaryTr:
      'Derin kanyonun iki yakasına betonarme ankraj ve yüksek çelik pilonlar dikin. Kule vinç ile I-profilleri yerleştirip ağır kamyon konvoyu yük testini geçin.',
    summaryEn:
      'Anchor deep concrete footings on both canyon rims, erect steel cable pylons with the tower crane, weld I-beam deck spans, and pass heavy convoy load testing.',
    budget: 2400000,
    targetElements: 22,
    requiresBridge: true,
    milestonesTr: [
      'İki yakada zemin etüdü ve derin kazı yapın',
      'Ankraj temellerine donatı + beton dökün',
      'Asma köprü pilonlarını ve çelik I-profil tabliyeyi kaynaklayın',
      'Ağır kamyon konvoyu ile köprü yük ve rüzgar testini geçin',
    ],
    milestonesEn: [
      'Survey bedrock and excavate both canyon abutments',
      'Pour reinforced concrete anchorage footings',
      'Erect cable pylons and weld steel I-beam deck spans',
      'Pass heavy convoy deflection and wind tunnel tests',
    ],
    blueprintNotesTr:
      'Tabliye I-profilleri kaynakla birleştirilmeli; pilonlar arası gerilim dağılımı FEM haritasında %75 altında kalmalıdır.',
    blueprintNotesEn:
      'I-beam deck girders must be arc-welded; FEM stress ratio across pylons must remain below 75%.',
  },
  {
    id: 'mountain_observatory',
    code: 'PRJ-03',
    titleTr: 'Dağ Zirvesi Gözlemevi ve Kulesi',
    titleEn: 'Mountain Peak Observatory & Telecom Tower',
    regionTr: 'Yüksek İrtifa — Dağ Geçidi',
    regionEn: 'High Altitude — Ridge Pass',
    summaryTr:
      'Sert kayayı TBM tünel makinesiyle delip çelik iksa yerleştirin. Yüksekte modüler çelik iskele kurarak rüzgara dayanıklı cam-çelik gözlemevi kulesini inşa edin.',
    summaryEn:
      'Bore through mountain granite with TBM ribs, erect modular steel scaffolding for high-altitude work, and weld a wind-resistant glass and steel observatory tower.',
    budget: 1950000,
    targetElements: 20,
    requiresTunnel: true,
    requiresSteelTower: true,
    milestonesTr: [
      'Dağ geçidinde TBM ile tünel delip çelik iksa kurun',
      'Zirveye donatılı temel atın',
      'Modüler iskele kurup çelik kolon ve cephe camlarını monte edin',
      'Rüzgar tüneli ve deprem sertifikasyonunu tamamlayın',
    ],
    milestonesEn: [
      'Bore mountain tunnel with TBM and install steel ribs',
      'Pour reinforced summit foundation',
      'Assemble scaffolding, steel columns, and curtain glass walls',
      'Complete wind tunnel and seismic certification',
    ],
    blueprintNotesTr:
      'Yüksek irtifa rüzgar yüküne karşı çelik kolonlar çapraz bağlanmalı, kış donunda antifriz beton kullanılmalıdır.',
    blueprintNotesEn:
      'Brace steel columns against high-altitude lateral wind shear; deploy antifreeze curing shelters in winter.',
  },
  {
    id: 'hydro_dam',
    code: 'PRJ-04',
    titleTr: 'Dev Hidroelektrik Barajı',
    titleEn: 'Mega Hydroelectric Arch Dam',
    regionTr: 'Akarsu Kanyonu — Havza',
    regionEn: 'River Gorge — Reservoir Basin',
    summaryTr:
      'İki vadi arasına dev beton kemer baraj duvarı örün. Kapakları kapattığınızda su seviyesi gerçekçi şekilde yükselecek ve türbinleri döndürerek MW elektrik üretecektir.',
    summaryEn:
      'Construct a massive parabolic concrete arch dam across the river gorge. Close spillway gates to raise reservoir head pressure and drive hydroelectric turbines.',
    budget: 3800000,
    targetElements: 24,
    requiresDam: true,
    milestonesTr: [
      'Vadi tabanında kaya zemine kadar temel kazısı yapın',
      'Yoğun demir donatı ve baraj kemer betonu bloklarını dökün',
      'Su ve enerji tesisat kanallarını bağlayın',
      'Baraj kapaklarını kapatıp su biriktirme ve türbin üretimini başlatın',
    ],
    milestonesEn: [
      'Excavate gorge bed down to solid bedrock',
      'Tie heavy rebar cages and pour arch dam monoliths',
      'Install penstock water and power conduits',
      'Close spillway gates to fill reservoir and generate MW power',
    ],
    blueprintNotesTr:
      'Kemer baraj hidrostatik itkiyi vadi yan kayalarına aktarır; tüm temeller donatılı olmalıdır.',
    blueprintNotesEn:
      'Arch geometry transfers hydrostatic thrust into canyon rock walls; every base monolith requires rebar.',
  },
  {
    id: 'autonomous_campus',
    code: 'PRJ-05',
    titleTr: 'Modern Otonom Teknoloji Kampüsü',
    titleEn: 'Autonomous Technology Campus',
    regionTr: 'E-Studios Merkez Vadi',
    regionEn: 'E-Studios Central Valley',
    summaryTr:
      'Çelik konstrüksiyon, akıllı cam cephe, iç tesisat ağları, peyzaj ve çevre aydınlatmasıyla başyapıt bir kampüs kompleksi inşa edip Enes Öztürk kitabesiyle mühürleyin.',
    summaryEn:
      'Deliver a flagship steel-and-glass campus with full MEP utility chases, interlocking paver landscaping, and the final Enes Öztürk architectural seal.',
    budget: 3200000,
    targetElements: 26,
    requiresSteelTower: true,
    milestonesTr: [
      'Zemin etüdü, kazı ve çoklu donatılı temel blokları',
      'Kule vinç ile çelik kolon ve I-profil iskelet montajı',
      'Su, elektrik tesisatı ve cam cephe sistemleri',
      'Kilitli parke, ağaçlandırma ve Nihai Eser Mührü',
    ],
    milestonesEn: [
      'Soil survey, excavation, and multi-bay reinforced footings',
      'Tower crane hoisting of steel columns and I-beams',
      'MEP conduits, waterproofing, and curtain glass installation',
      'Paver landscaping, trees, and Final Enes Öztürk Plaque',
    ],
    blueprintNotesTr:
      'Kampüsün tam statik sertifikası için tüm kolonlar zemine oturmalı, tesisat bağlantıları tamamlanmalıdır.',
    blueprintNotesEn:
      'All steel columns must map directly to reinforced footings with full MEP conduit routing.',
  },
  {
    id: 'free_architect',
    code: 'FREE-00',
    titleTr: 'Serbest Mimar Modu (Özgür Tasarım)',
    titleEn: 'Free Architect Mode (Sandbox)',
    regionTr: 'Açık Vadi — Sınırsız Şantiye',
    regionEn: 'Open Valley — Unbounded Site',
    summaryTr:
      'Görev kısıtlaması olmadan kendi evinizi, kalenizi, köprünüzü veya atölyenizi sıfırdan çizip inşa edin. Tüm makineler, malzemeler ve FEM statik motoru emrinizde.',
    summaryEn:
      'Design and build your own residence, fortress, bridge, or workshop from scratch with full access to every crane, excavator, material, and the live FEM physics engine.',
    budget: 9900000,
    targetElements: 12,
    milestonesTr: [
      'Arazide istediğiniz noktada kazı veya taş/çelik inşa başlatın',
      'FEM Gerilim Haritası ve Deprem Testi ile tasarımınızı doğrulayın',
      'Eserinizi .enesbuild formatında kaydedin ve portfolyo karesi çekin',
    ],
    milestonesEn: [
      'Excavate or erect stone, timber, and steel anywhere on the valley',
      'Validate structural statics with FEM Heatmap and Seismic Testing',
      'Export your creation as .enesbuild and capture portfolio photography',
    ],
    blueprintNotesTr:
      'Özgür Tasarım Modunda tüm tarihi ve modern yapı kütüphanesi kilitleri açıktır.',
    blueprintNotesEn:
      'All historical masonry and modern steel catalogs are unlocked in Free Architect Mode.',
  },
];
