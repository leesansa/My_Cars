// 차종 시드 (설계 6.4): 국산 6개 제조사의 현행 · 직전 세대 인기 모델과 2000년대 이후 구세대 + 수입 주요 모델.
// 제조사 공식 라인업을 수작업으로 정리한 참고 목록이다. 정비 규칙은 연료 타입으로 정해지므로 연식 범위가 조금 틀려도 계산에는 영향이 없다.
// id 는 바꾸지 않는다(사용자 차량이 참조). 수소차 등 지원하지 않는 연료만 있는 모델은 넣지 않는다
import type { FuelType } from '../../../lib/domain/types'

export interface VehicleModelSeed {
  id: string
  maker: string
  name: string
  generation: string | null
  yearFrom: number
  yearTo: number | null
  fuelTypes: FuelType[]
}

const G: FuelType = 'GASOLINE'
const D: FuelType = 'DIESEL'
const L: FuelType = 'LPG'
const H: FuelType = 'HYBRID'
const E: FuelType = 'EV'

const m = (id: string, maker: string, name: string, generation: string | null, yearFrom: number, yearTo: number | null, fuelTypes: FuelType[]): VehicleModelSeed =>
  ({ id, maker, name, generation, yearFrom, yearTo, fuelTypes })

export const VEHICLE_MODELS: VehicleModelSeed[] = [
  // 현대
  m('hyundai-casper', '현대', '캐스퍼', 'AX1', 2021, null, [G]),
  m('hyundai-casper-electric', '현대', '캐스퍼 일렉트릭', 'AX1', 2024, null, [E]),
  m('hyundai-avante-cn7', '현대', '아반떼', 'CN7', 2020, null, [G, H, L]),
  m('hyundai-avante-ad', '현대', '아반떼', 'AD', 2015, 2020, [G, D, L]),
  m('hyundai-avante-md', '현대', '아반떼', 'MD', 2010, 2015, [G, D]),
  m('hyundai-avante-hd', '현대', '아반떼', 'HD', 2006, 2010, [G, D, H]),
  m('hyundai-avante-xd', '현대', '아반떼', 'XD', 2000, 2006, [G, D]),
  m('hyundai-sonata-dn8', '현대', '쏘나타', 'DN8', 2019, null, [G, H, L]),
  m('hyundai-sonata-lf', '현대', '쏘나타', 'LF', 2014, 2019, [G, D, L, H]),
  m('hyundai-sonata-yf', '현대', '쏘나타', 'YF', 2009, 2014, [G, L, H]),
  m('hyundai-sonata-nf', '현대', '쏘나타', 'NF', 2004, 2009, [G, D, L]),
  m('hyundai-grandeur-gn7', '현대', '그랜저', 'GN7', 2022, null, [G, H, L]),
  m('hyundai-grandeur-ig', '현대', '그랜저', 'IG', 2016, 2022, [G, D, L, H]),
  m('hyundai-grandeur-hg', '현대', '그랜저', 'HG', 2011, 2016, [G, D, L, H]),
  m('hyundai-grandeur-tg', '현대', '그랜저', 'TG', 2005, 2011, [G, L]),
  m('hyundai-genesis-bh', '현대', '제네시스', 'BH', 2008, 2013, [G]),
  m('hyundai-venue', '현대', '베뉴', 'QX', 2019, null, [G]),
  m('hyundai-kona-sx2', '현대', '코나', 'SX2', 2023, null, [G, H, E]),
  m('hyundai-kona-os', '현대', '코나', 'OS', 2017, 2023, [G, D, H, E]),
  m('hyundai-tucson-nx4', '현대', '투싼', 'NX4', 2020, null, [G, D, H]),
  m('hyundai-tucson-tl', '현대', '투싼', 'TL', 2015, 2020, [G, D]),
  m('hyundai-tucson-lm', '현대', '투싼', 'LM', 2009, 2015, [G, D]),
  m('hyundai-tucson-jm', '현대', '투싼', 'JM', 2004, 2009, [G, D]),
  m('hyundai-santafe-mx5', '현대', '싼타페', 'MX5', 2023, null, [G, H]),
  m('hyundai-santafe-tm', '현대', '싼타페', 'TM', 2018, 2023, [G, D, H]),
  m('hyundai-santafe-dm', '현대', '싼타페', 'DM', 2012, 2018, [G, D]),
  m('hyundai-santafe-cm', '현대', '싼타페', 'CM', 2005, 2012, [G, D]),
  m('hyundai-palisade-lx3', '현대', '팰리세이드', 'LX3', 2025, null, [G, H]),
  m('hyundai-palisade-lx2', '현대', '팰리세이드', 'LX2', 2018, 2025, [G, D]),
  m('hyundai-staria', '현대', '스타리아', 'US4', 2021, null, [D, L, H]),
  m('hyundai-grand-starex', '현대', '그랜드 스타렉스', 'TQ', 2007, 2021, [D, L]),
  m('hyundai-porter2', '현대', '포터 II', null, 2004, null, [D, L, E]),
  m('hyundai-ioniq5', '현대', '아이오닉 5', 'NE', 2021, null, [E]),
  m('hyundai-ioniq6', '현대', '아이오닉 6', 'CE', 2022, null, [E]),
  m('hyundai-ioniq9', '현대', '아이오닉 9', 'ME', 2025, null, [E]),

  // 기아
  m('kia-morning-ja', '기아', '모닝', 'JA', 2017, null, [G, L]),
  m('kia-morning-ta', '기아', '모닝', 'TA', 2011, 2017, [G, L]),
  m('kia-morning-sa', '기아', '모닝', 'SA', 2004, 2011, [G, L]),
  m('kia-ray', '기아', '레이', 'TAM', 2011, null, [G, E]),
  m('kia-k3-bd', '기아', 'K3', 'BD', 2018, 2024, [G]),
  m('kia-k3-yd', '기아', 'K3', 'YD', 2012, 2018, [G, D]),
  m('kia-k5-dl3', '기아', 'K5', 'DL3', 2019, null, [G, H, L]),
  m('kia-k5-jf', '기아', 'K5', 'JF', 2015, 2019, [G, D, L, H]),
  m('kia-k5-tf', '기아', 'K5', 'TF', 2010, 2015, [G, L, H]),
  m('kia-k8-gl3', '기아', 'K8', 'GL3', 2021, null, [G, H, L]),
  m('kia-k7-yg', '기아', 'K7', 'YG', 2016, 2021, [G, D, L, H]),
  m('kia-k7-vg', '기아', 'K7', 'VG', 2009, 2016, [G, L, H]),
  m('kia-k9-rj', '기아', 'K9', 'RJ', 2018, null, [G]),
  m('kia-seltos-sp2', '기아', '셀토스', 'SP2', 2019, null, [G, D]),
  m('kia-niro-sg2', '기아', '니로', 'SG2', 2022, null, [H, E]),
  m('kia-niro-de', '기아', '니로', 'DE', 2016, 2022, [H, E]),
  m('kia-sportage-nq5', '기아', '스포티지', 'NQ5', 2021, null, [G, D, H, L]),
  m('kia-sportage-ql', '기아', '스포티지', 'QL', 2015, 2021, [G, D]),
  m('kia-sportage-sl', '기아', '스포티지', 'SL', 2010, 2015, [G, D]),
  m('kia-sorento-mq4', '기아', '쏘렌토', 'MQ4', 2020, null, [G, D, H]),
  m('kia-sorento-um', '기아', '쏘렌토', 'UM', 2014, 2020, [G, D, L]),
  m('kia-sorento-xm', '기아', '쏘렌토', 'XM', 2009, 2014, [G, D]),
  m('kia-carnival-ka4', '기아', '카니발', 'KA4', 2020, null, [G, D, H]),
  m('kia-carnival-yp', '기아', '카니발', 'YP', 2014, 2020, [G, D]),
  m('kia-carnival-vq', '기아', '카니발', 'VQ', 2005, 2014, [G, D]),
  m('kia-mohave-hm', '기아', '모하비', 'HM', 2008, null, [D]),
  m('kia-ev3', '기아', 'EV3', 'SV1', 2024, null, [E]),
  m('kia-ev4', '기아', 'EV4', null, 2025, null, [E]),
  m('kia-ev6', '기아', 'EV6', 'CV', 2021, null, [E]),
  m('kia-ev9', '기아', 'EV9', 'MV', 2023, null, [E]),
  m('kia-bongo3', '기아', '봉고 III', null, 2004, null, [D, L, E]),
  m('kia-tasman', '기아', '타스만', 'TK', 2025, null, [G]),

  // 제네시스
  m('genesis-g70', '제네시스', 'G70', 'IK', 2017, null, [G, D]),
  m('genesis-g80-rg3', '제네시스', 'G80', 'RG3', 2020, null, [G, D, E]),
  m('genesis-g80-dh', '제네시스', 'G80', 'DH', 2016, 2020, [G, D]),
  m('genesis-g90-rs4', '제네시스', 'G90', 'RS4', 2021, null, [G]),
  m('genesis-gv60', '제네시스', 'GV60', 'JW', 2021, null, [E]),
  m('genesis-gv70', '제네시스', 'GV70', 'JK1', 2020, null, [G, D, E]),
  m('genesis-gv80', '제네시스', 'GV80', 'JX1', 2020, null, [G, D]),

  // 쉐보레
  m('chevrolet-spark', '쉐보레', '스파크', 'M400', 2015, 2022, [G]),
  m('chevrolet-spark-m300', '쉐보레', '스파크', 'M300', 2011, 2015, [G, L]),
  m('chevrolet-trax-crossover', '쉐보레', '트랙스 크로스오버', null, 2023, null, [G]),
  m('chevrolet-trailblazer', '쉐보레', '트레일블레이저', null, 2020, null, [G]),
  m('chevrolet-malibu', '쉐보레', '말리부', null, 2016, 2022, [G, D]),
  m('chevrolet-malibu-v300', '쉐보레', '말리부', 'V300', 2011, 2016, [G, D, L]),
  m('chevrolet-cruze', '쉐보레', '크루즈', null, 2011, 2018, [G, D]),
  m('chevrolet-orlando', '쉐보레', '올란도', null, 2011, 2018, [G, D, L]),
  m('chevrolet-trax', '쉐보레', '트랙스', null, 2013, 2022, [G, D]),
  m('chevrolet-equinox', '쉐보레', '이쿼녹스', null, 2018, null, [G, D]),
  m('chevrolet-traverse', '쉐보레', '트래버스', null, 2019, null, [G]),
  m('chevrolet-colorado', '쉐보레', '콜로라도', null, 2019, null, [G]),
  m('chevrolet-tahoe', '쉐보레', '타호', null, 2022, null, [G]),
  m('chevrolet-bolt-ev', '쉐보레', '볼트 EV', null, 2017, 2023, [E]),

  // 르노코리아
  m('renault-arkana', '르노코리아', '아르카나(XM3)', null, 2020, null, [G, H]),
  m('renault-qm6', '르노코리아', 'QM6', null, 2016, null, [G, D, L]),
  m('renault-sm6', '르노코리아', 'SM6', null, 2016, 2023, [G, D, L]),
  m('renault-sm5-l43', '르노코리아', 'SM5', 'L43', 2010, 2019, [G, D, L]),
  m('renault-sm7-l47', '르노코리아', 'SM7', 'L47', 2011, 2019, [G, L]),
  m('renault-sm3-l38', '르노코리아', 'SM3', 'L38', 2009, 2020, [G, D, E]),
  m('renault-qm3', '르노코리아', 'QM3', null, 2013, 2019, [D]),
  m('renault-qm5', '르노코리아', 'QM5', null, 2007, 2016, [G, D]),
  m('renault-grand-koleos', '르노코리아', '그랑 콜레오스', null, 2024, null, [G, H]),
  m('renault-scenic', '르노코리아', '세닉', null, 2025, null, [E]),

  // KGM (KG 모빌리티)
  m('kgm-tivoli', 'KGM', '티볼리', null, 2015, null, [G, D]),
  m('kgm-korando', 'KGM', '코란도', 'C300', 2019, null, [G, D, E]),
  m('kgm-korando-c', 'KGM', '코란도 C', 'C200', 2011, 2019, [G, D]),
  m('kgm-korando-sports', 'KGM', '코란도 스포츠', null, 2012, 2018, [D]),
  m('kgm-korando-turismo', 'KGM', '코란도 투리스모', null, 2013, 2019, [D]),
  m('kgm-torres', 'KGM', '토레스', null, 2022, null, [G, H]),
  m('kgm-torres-evx', 'KGM', '토레스 EVX', null, 2023, null, [E]),
  m('kgm-rexton', 'KGM', '렉스턴', null, 2017, null, [D]),
  m('kgm-rexton-sports', 'KGM', '렉스턴 스포츠', null, 2018, null, [D]),
  m('kgm-rexton-w', 'KGM', '렉스턴 W', null, 2012, 2017, [D]),
  m('kgm-actyon', 'KGM', '액티언', null, 2024, null, [G]),
  m('kgm-actyon-c100', 'KGM', '액티언', 'C100', 2005, 2011, [D]),

  // 수입
  m('bmw-3-series-g20', 'BMW', '3시리즈', 'G20', 2019, null, [G, D, H]),
  m('bmw-3-series-f30', 'BMW', '3시리즈', 'F30', 2012, 2019, [G, D, H]),
  m('bmw-5-series-g60', 'BMW', '5시리즈', 'G60', 2023, null, [G, D, H, E]),
  m('bmw-5-series-g30', 'BMW', '5시리즈', 'G30', 2017, 2023, [G, D, H]),
  m('bmw-5-series-f10', 'BMW', '5시리즈', 'F10', 2010, 2017, [G, D, H]),
  m('bmw-x3-g45', 'BMW', 'X3', 'G45', 2024, null, [G, D, H]),
  m('bmw-x5-g05', 'BMW', 'X5', 'G05', 2018, null, [G, D, H]),
  m('benz-c-class-w206', '메르세데스-벤츠', 'C-클래스', 'W206', 2021, null, [G, D, H]),
  m('benz-c-class-w205', '메르세데스-벤츠', 'C-클래스', 'W205', 2014, 2021, [G, D, H]),
  m('benz-e-class-w214', '메르세데스-벤츠', 'E-클래스', 'W214', 2023, null, [G, D, H]),
  m('benz-e-class-w213', '메르세데스-벤츠', 'E-클래스', 'W213', 2016, 2023, [G, D, H]),
  m('benz-e-class-w212', '메르세데스-벤츠', 'E-클래스', 'W212', 2009, 2016, [G, D, H]),
  m('benz-glc-x254', '메르세데스-벤츠', 'GLC', 'X254', 2022, null, [G, D, H]),
  m('tesla-model-3', '테슬라', '모델 3', null, 2019, null, [E]),
  m('tesla-model-y', '테슬라', '모델 Y', null, 2021, null, [E]),
  m('audi-a6-c8', '아우디', 'A6', 'C8', 2018, null, [G, D]),
  m('volkswagen-tiguan', '폭스바겐', '티구안', null, 2016, null, [G, D]),
  m('volvo-xc60', '볼보', 'XC60', null, 2017, null, [G, H]),
  m('toyota-camry', '토요타', '캠리', null, 2017, null, [G, H]),
  m('toyota-rav4', '토요타', 'RAV4', null, 2019, null, [H]),
  m('lexus-es', '렉서스', 'ES', null, 2018, null, [H]),
  m('honda-accord', '혼다', '어코드', null, 2018, null, [G, H]),
  m('mini-cooper', '미니', '쿠퍼', null, 2014, null, [G, E]),
]
