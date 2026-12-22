export const DEMO_PASSWORD = 'demo1234'

export interface DemoAccount {
  businessName: string
  ownerName: string
  email: string
}

export const demoAccounts: DemoAccount[] = [
  {
    businessName: 'Kopi Senja',
    ownerName: 'Rina Pratama',
    email: 'kopi.senja@demo.local',
  },
  {
    businessName: 'Kopi Pagi',
    ownerName: 'Dimas Saputra',
    email: 'kopi.pagi@demo.local',
  },
  {
    businessName: 'Kopi Kita',
    ownerName: 'Sari Lestari',
    email: 'kopi.kita@demo.local',
  },
]
