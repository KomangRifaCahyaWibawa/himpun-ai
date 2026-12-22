import type {
  DemoData,
  Product,
  PurchaseNeed,
  SpecificationSnapshot,
} from '../types/demo.ts'
import { DEMO_PASSWORD } from './demoAccounts.ts'

const products: Product[] = [
  {
    id: 'p1',
    name: 'Gelas Plastik PET 16 oz',
    category: 'Gelas Plastik',
    description:
      'Gelas plastik bening bahan PET dengan tutup dan sedotan. Cocok untuk kopi dingin, teh, dan minuman es.',
    size: '16 oz',
    material: 'PET',
    unit: 'pcs',
    imageUrl: '/products/gelas-pet-16oz.svg',
  },
  {
    id: 'p2',
    name: 'Gelas Plastik PP 12 oz',
    category: 'Gelas Plastik',
    description:
      'Gelas plastik PP tahan panas untuk minuman dingin maupun hangat. Pas untuk kopi susu dan minuman racikan.',
    size: '12 oz',
    material: 'PP',
    unit: 'pcs',
    imageUrl: '/products/gelas-pp-12oz.svg',
  },
  {
    id: 'p6',
    name: 'Gelas Plastik PET 22 oz',
    category: 'Gelas Plastik',
    description:
      'Gelas plastik PET ukuran besar untuk minuman es dan mocktail. Cocok untuk menu signature berukuran jumbo.',
    size: '22 oz',
    material: 'PET',
    unit: 'pcs',
    imageUrl: '/products/gelas-pet-22oz.svg',
  },
  {
    id: 'p3',
    name: 'Tutup Gelas 72 mm',
    category: 'Tutup Gelas',
    description:
      'Tutup gelas plastik PP diameter 72 mm untuk gelas minuman 12–16 oz. Rapat dan mudah dipasang.',
    size: '72 mm',
    material: 'PP',
    unit: 'pcs',
    imageUrl: '/products/tutup-gelas.svg',
  },
  {
    id: 'p4',
    name: 'Paper Bag Kraft Sedang',
    category: 'Paper Bag',
    description:
      'Paper bag kraft ukuran sedang untuk membawa 2–3 gelas atau satu kotak makanan. Nyaman dibawa pulang.',
    size: '25 × 15 × 30 cm',
    material: 'Kraft',
    unit: 'pcs',
    imageUrl: '/products/paper-bag.svg',
  },
  {
    id: 'p5',
    name: 'Kemasan Makanan Kotak 750 ml',
    category: 'Kemasan Makanan',
    description:
      'Kemasan makanan kotak 750 ml berbahan PP food grade. Cocok untuk rice bowl, nasi kotak, dan lauk siap saji.',
    size: '750 ml',
    material: 'PP Food Grade',
    unit: 'pcs',
    imageUrl: '/products/kemasan-makanan.svg',
  },
]

function snapshotOf(product: Product): SpecificationSnapshot {
  return {
    category: product.category,
    size: product.size,
    material: product.material,
    unit: product.unit,
  }
}

function productById(id: string): Product {
  const product = products.find((item) => item.id === id)
  if (!product) throw new Error(`Produk seed tidak ditemukan: ${id}`)
  return product
}

const needSeed: Array<
  [
    id: string,
    businessId: string,
    productId: string,
    quantity: number,
    note: string,
    createdAt: string,
    groupOrderId?: string,
  ]
> = [
  [
    'need-1',
    'biz-1',
    'p1',
    100,
    'Untuk stok gelas minuman es akhir pekan.',
    '2026-12-17T09:10:00+07:00',
  ],
  [
    'need-2',
    'biz-2',
    'p1',
    150,
    'Kebutuhan rutin gelas untuk kopi dingin.',
    '2026-12-17T11:25:00+07:00',
  ],
  [
    'need-3',
    'biz-3',
    'p1',
    250,
    'Persiapan menu minuman es untuk libur akhir tahun.',
    '2026-12-18T08:40:00+07:00',
  ],
  [
    'need-4',
    'biz-1',
    'p3',
    200,
    'Tutup gelas untuk stok gelas 16 oz.',
    '2026-12-18T14:05:00+07:00',
    'order-2',
  ],
  [
    'need-5',
    'biz-2',
    'p3',
    150,
    '',
    '2026-12-18T14:20:00+07:00',
    'order-2',
  ],
  [
    'need-6',
    'biz-3',
    'p3',
    150,
    'Melengkapi kebutuhan tutup gelas minggu ini.',
    '2026-12-18T15:10:00+07:00',
    'order-2',
  ],
  [
    'need-7',
    'biz-1',
    'p4',
    150,
    'Paper bag untuk pesanan bawa pulang.',
    '2026-12-15T10:30:00+07:00',
  ],
  [
    'need-8',
    'biz-2',
    'p4',
    300,
    'Stok paper bag untuk dua gerai.',
    '2026-12-15T13:45:00+07:00',
  ],
  [
    'need-9',
    'biz-3',
    'p4',
    100,
    '',
    '2026-12-16T09:15:00+07:00',
  ],
  [
    'need-10',
    'biz-2',
    'p5',
    200,
    'Kemasan makanan untuk menu nasi kotak.',
    '2026-12-17T15:00:00+07:00',
  ],
]

const needs: PurchaseNeed[] = needSeed.map(
  ([id, businessId, productId, quantity, note, createdAt, groupOrderId]) => ({
    id,
    businessId,
    productId,
    quantity,
    specification: snapshotOf(productById(productId)),
    note,
    status: groupOrderId ? 'drafted' : 'open',
    groupOrderId,
    createdAt,
  }),
)

type PriceTier = [
  supplierId: string,
  productId: string,
  minQuantity: number,
  maxQuantity: number,
  unitPrice: number,
]

const priceTiers: PriceTier[] = [
  ['sup-1', 'p1', 100, 199, 1000],
  ['sup-1', 'p1', 200, 399, 900],
  ['sup-1', 'p1', 400, 599, 800],
  ['sup-2', 'p1', 100, 199, 1050],
  ['sup-2', 'p1', 200, 399, 950],
  ['sup-2', 'p1', 400, 599, 820],
  ['sup-3', 'p1', 200, 399, 920],
  ['sup-3', 'p1', 400, 599, 850],

  ['sup-1', 'p2', 100, 199, 850],
  ['sup-1', 'p2', 200, 399, 750],
  ['sup-1', 'p2', 400, 599, 700],
  ['sup-2', 'p2', 100, 199, 820],
  ['sup-2', 'p2', 200, 399, 780],
  ['sup-2', 'p2', 400, 599, 720],
  ['sup-3', 'p2', 200, 399, 740],
  ['sup-3', 'p2', 400, 599, 690],

  ['sup-1', 'p6', 100, 199, 1300],
  ['sup-1', 'p6', 200, 399, 1200],
  ['sup-1', 'p6', 400, 599, 1100],
  ['sup-2', 'p6', 200, 399, 1180],
  ['sup-2', 'p6', 400, 599, 1080],
  ['sup-3', 'p6', 400, 599, 1090],

  ['sup-1', 'p3', 100, 199, 350],
  ['sup-1', 'p3', 200, 399, 320],
  ['sup-1', 'p3', 400, 599, 300],
  ['sup-2', 'p3', 100, 199, 340],
  ['sup-2', 'p3', 200, 399, 330],
  ['sup-2', 'p3', 400, 599, 310],
  ['sup-3', 'p3', 200, 399, 315],
  ['sup-3', 'p3', 400, 599, 310],

  ['sup-1', 'p4', 100, 199, 1250],
  ['sup-1', 'p4', 200, 399, 1150],
  ['sup-1', 'p4', 400, 599, 1050],
  ['sup-2', 'p4', 100, 199, 1300],
  ['sup-2', 'p4', 200, 399, 1120],
  ['sup-2', 'p4', 400, 599, 1080],
  ['sup-3', 'p4', 200, 399, 1180],
  ['sup-3', 'p4', 400, 599, 1020],

  ['sup-1', 'p5', 100, 199, 1600],
  ['sup-1', 'p5', 200, 399, 1450],
  ['sup-1', 'p5', 400, 599, 1350],
  ['sup-2', 'p5', 100, 199, 1550],
  ['sup-2', 'p5', 200, 399, 1500],
  ['sup-2', 'p5', 400, 599, 1380],
  ['sup-3', 'p5', 200, 399, 1480],
  ['sup-3', 'p5', 400, 599, 1320],
]

export const seedData: DemoData = {
  businesses: [
    {
      id: 'biz-1',
      name: 'Kopi Senja',
      ownerName: 'Rina Pratama',
      businessType: 'Kedai Kopi',
      address: 'Jl. Braga No. 12, Bandung',
    },
    {
      id: 'biz-2',
      name: 'Kopi Pagi',
      ownerName: 'Dimas Saputra',
      businessType: 'Kedai Kopi',
      address: 'Jl. Kemang Raya No. 8, Jakarta Selatan',
    },
    {
      id: 'biz-3',
      name: 'Kopi Kita',
      ownerName: 'Sari Lestari',
      businessType: 'Kedai Kopi',
      address: 'Jl. Kaliurang Km 5, Yogyakarta',
    },
  ],
  accounts: [
    {
      id: 'acc-1',
      businessId: 'biz-1',
      fullName: 'Rina Pratama',
      email: 'kopi.senja@demo.local',
      password: DEMO_PASSWORD,
      role: 'owner',
    },
    {
      id: 'acc-2',
      businessId: 'biz-2',
      fullName: 'Dimas Saputra',
      email: 'kopi.pagi@demo.local',
      password: DEMO_PASSWORD,
      role: 'owner',
    },
    {
      id: 'acc-3',
      businessId: 'biz-3',
      fullName: 'Sari Lestari',
      email: 'kopi.kita@demo.local',
      password: DEMO_PASSWORD,
      role: 'owner',
    },
  ],
  products,
  suppliers: [
    {
      id: 'sup-1',
      name: 'CV Kemasan Nusantara',
      description:
        'Supplier gelas dan kemasan food grade dengan pengiriman dari Bandung.',
    },
    {
      id: 'sup-2',
      name: 'PT Sumber Kemasan',
      description:
        'Produsen kemasan plastik dan kertas untuk usaha F&B dengan pengiriman dari Jakarta.',
    },
    {
      id: 'sup-3',
      name: 'Toko Kemasan Jaya',
      description:
        'Distributor kemasan grosir dengan harga kompetitif dan pengiriman dari Surabaya.',
    },
  ],
  supplierPrices: priceTiers.map(
    ([supplierId, productId, minQuantity, maxQuantity, unitPrice], index) => ({
      id: `sp-${String(index + 1).padStart(2, '0')}`,
      supplierId,
      productId,
      minQuantity,
      maxQuantity,
      unitPrice,
    }),
  ),
  needs,
  groupOrders: [
    {
      id: 'order-1',
      orderNumber: 'GO-2026-001',
      productId: 'p4',
      supplierId: 'sup-3',
      status: 'finalized',
      totalQuantity: 400,
      totalAmount: 408000,
      items: [
        { businessId: 'biz-1', productId: 'p4', quantity: 150, unitPrice: 1020, subtotal: 153000 },
        { businessId: 'biz-2', productId: 'p4', quantity: 150, unitPrice: 1020, subtotal: 153000 },
        { businessId: 'biz-3', productId: 'p4', quantity: 100, unitPrice: 1020, subtotal: 102000 },
      ],
      approvals: [
        {
          id: 'ap-101',
          groupOrderId: 'order-1',
          businessId: 'biz-1',
          status: 'approved',
          respondedAt: '2026-12-09T09:30:00+07:00',
          createdAt: '2026-12-08T10:00:00+07:00',
        },
        {
          id: 'ap-102',
          groupOrderId: 'order-1',
          businessId: 'biz-2',
          status: 'approved',
          respondedAt: '2026-12-09T13:10:00+07:00',
          createdAt: '2026-12-08T10:00:00+07:00',
        },
        {
          id: 'ap-103',
          groupOrderId: 'order-1',
          businessId: 'biz-3',
          status: 'approved',
          respondedAt: '2026-12-10T08:20:00+07:00',
          createdAt: '2026-12-08T10:00:00+07:00',
        },
      ],
      recommendation:
        'Toko Kemasan Jaya dipilih karena menawarkan harga terendah Rp1.020 per pcs untuk tier 400–599 pcs. Total 400 pcs menjadi Rp408.000.',
      createdAt: '2026-12-08T10:00:00+07:00',
      updatedAt: '2026-12-10T09:00:00+07:00',
    },
    {
      id: 'order-2',
      orderNumber: 'GO-2026-002',
      productId: 'p3',
      supplierId: 'sup-1',
      status: 'pending_approval',
      totalQuantity: 500,
      totalAmount: 150000,
      items: [
        { businessId: 'biz-1', productId: 'p3', quantity: 200, unitPrice: 300, subtotal: 60000 },
        { businessId: 'biz-2', productId: 'p3', quantity: 150, unitPrice: 300, subtotal: 45000 },
        { businessId: 'biz-3', productId: 'p3', quantity: 150, unitPrice: 300, subtotal: 45000 },
      ],
      approvals: [
        {
          id: 'ap-1',
          groupOrderId: 'order-2',
          businessId: 'biz-1',
          status: 'pending',
          createdAt: '2026-12-18T16:40:00+07:00',
        },
        {
          id: 'ap-2',
          groupOrderId: 'order-2',
          businessId: 'biz-2',
          status: 'approved',
          respondedAt: '2026-12-19T08:15:00+07:00',
          createdAt: '2026-12-18T16:40:00+07:00',
        },
        {
          id: 'ap-3',
          groupOrderId: 'order-2',
          businessId: 'biz-3',
          status: 'approved',
          respondedAt: '2026-12-19T09:05:00+07:00',
          createdAt: '2026-12-18T16:40:00+07:00',
        },
      ],
      recommendation:
        'CV Kemasan Nusantara dipilih karena menawarkan harga terendah Rp300 per pcs untuk tier 400–599 pcs. Total 500 pcs menjadi Rp150.000.',
      createdAt: '2026-12-18T16:40:00+07:00',
      updatedAt: '2026-12-19T09:05:00+07:00',
    },
  ],
  currentAccountId: null,
}
