export type MachineStatus = 'available' | 'rented' | 'reserved' | 'service' | 'delivery';
export type MachineType = 'excavator' | 'skidsteer' | 'scissor' | 'boom' | 'telehandler' | 'trailer' | 'generator' | 'compressor';

export interface Machine {
  id: string;
  name: string;
  type: MachineType;
  status: MachineStatus;
  spot: string;
  x: number;
  z: number;
  rotY: number;
  color: number;
  ratePerDay: number;
  hours: number;
  customer?: string;
  jobSite?: string;
  dueBack?: string;      // display label
  dueInMin?: number;     // simulation countdown for rented machines
  goesOut?: string;
  note?: string;
}

export const STATUS_META: Record<MachineStatus, { label: string; hex: string; ring: number }> = {
  available: { label: 'Available', hex: '#16A34A', ring: 0x16a34a },
  rented: { label: 'Out on rent', hex: '#64748B', ring: 0x94a3b8 },
  reserved: { label: 'Reserved', hex: '#D97706', ring: 0xd97706 },
  service: { label: 'In service', hex: '#DC2626', ring: 0xdc2626 },
  delivery: { label: 'Ready for delivery', hex: '#2563EB', ring: 0x2563eb },
};

// Yard layout: two machine rows (north z=-13, south z=13), service bay west, gate east.
export const SEED_MACHINES: Machine[] = [
  { id: 'EX-204', name: 'Mini Excavator 3.5T', type: 'excavator', status: 'available', spot: 'A1', x: -24, z: -13, rotY: 0.15, color: 0xe8632b, ratePerDay: 285, hours: 1842 },
  { id: 'EX-211', name: 'Mini Excavator 5T', type: 'excavator', status: 'rented', spot: 'A2', x: -17, z: -13, rotY: 0, color: 0xf2b705, ratePerDay: 340, hours: 2210, customer: 'Heartland Grading LLC', jobSite: 'Waukee — Kettlestone Blvd', dueBack: 'Today 4:30 PM', dueInMin: 95 },
  { id: 'SS-118', name: 'Skid Steer S650', type: 'skidsteer', status: 'available', spot: 'A3', x: -10, z: -13, rotY: -0.1, color: 0xf5f5f4, ratePerDay: 245, hours: 3105 },
  { id: 'SS-122', name: 'Track Loader T590', type: 'skidsteer', status: 'reserved', spot: 'A4', x: -3, z: -13, rotY: 0.05, color: 0xe8632b, ratePerDay: 265, hours: 1987, customer: 'Prairie Creek Builders', goesOut: 'Tomorrow 7:00 AM', note: 'Bucket + pallet forks' },
  { id: 'SL-340', name: 'Scissor Lift 26ft', type: 'scissor', status: 'available', spot: 'A5', x: 4, z: -13, rotY: 0, color: 0x0e7c86, ratePerDay: 145, hours: 964 },
  { id: 'SL-355', name: 'Scissor Lift 32ft', type: 'scissor', status: 'rented', spot: 'A6', x: 11, z: -13, rotY: 0, color: 0xf2b705, ratePerDay: 165, hours: 1204, customer: 'Des Moines Electric Co-op', jobSite: 'Urbandale — Meredith Dr', dueBack: 'Today 3:00 PM', dueInMin: 40 },
  { id: 'BL-410', name: 'Boom Lift 45ft', type: 'boom', status: 'delivery', spot: 'Gate 1', x: 26, z: -6, rotY: -Math.PI / 2, color: 0xe8632b, ratePerDay: 320, hours: 1533, customer: 'Capital City Roofing', jobSite: 'Downtown Des Moines — 6th Ave', goesOut: 'Today 1:15 PM', note: 'Loaded checks done, fuel full' },
  { id: 'TH-090', name: 'Telehandler 8k', type: 'telehandler', status: 'available', spot: 'B1', x: -24, z: 13, rotY: Math.PI, color: 0xf2b705, ratePerDay: 295, hours: 2760 },
  { id: 'TH-097', name: 'Telehandler 10k', type: 'telehandler', status: 'rented', spot: 'B2', x: -17, z: 13, rotY: Math.PI, color: 0xe8632b, ratePerDay: 330, hours: 3018, customer: 'Iowa Ag Builders', jobSite: 'Grimes — SE 37th St', dueBack: 'Tomorrow 9:00 AM', dueInMin: 1500 },
  { id: 'DT-512', name: 'Dump Trailer 14ft', type: 'trailer', status: 'available', spot: 'B3', x: -10, z: 13, rotY: Math.PI + 0.08, color: 0x334155, ratePerDay: 110, hours: 0 },
  { id: 'DT-518', name: 'Dump Trailer 16ft', type: 'trailer', status: 'reserved', spot: 'B4', x: -3, z: 13, rotY: Math.PI, color: 0x475569, ratePerDay: 125, hours: 0, customer: 'Saylorville Landscaping', goesOut: 'Today 5:00 PM' },
  { id: 'GN-620', name: 'Generator 45kVA', type: 'generator', status: 'available', spot: 'B5', x: 4, z: 13, rotY: Math.PI, color: 0x0e7c86, ratePerDay: 190, hours: 4210 },
  { id: 'AC-705', name: 'Air Compressor 185', type: 'compressor', status: 'rented', spot: 'B6', x: 11, z: 13, rotY: Math.PI, color: 0xf5f5f4, ratePerDay: 135, hours: 2890, customer: 'Mid-Iowa Concrete', jobSite: 'Ankeny — Oralabor Rd', dueBack: 'Today 2:00 PM', dueInMin: 18 },
  { id: 'EX-219', name: 'Mini Excavator 1.7T', type: 'excavator', status: 'service', spot: 'Service 1', x: -31, z: 2, rotY: Math.PI / 2, color: 0xf2b705, ratePerDay: 215, hours: 3422, note: 'Hydraulic hose — parts in, ETA today' },
  { id: 'SS-130', name: 'Skid Steer S450', type: 'skidsteer', status: 'service', spot: 'Service 2', x: -31, z: -5, rotY: Math.PI / 2, color: 0xf5f5f4, ratePerDay: 225, hours: 4108, note: '500-hr service + tracks inspection' },
  { id: 'GN-633', name: 'Generator 25kVA', type: 'generator', status: 'delivery', spot: 'Gate 2', x: 26, z: 4, rotY: -Math.PI / 2, color: 0xe8632b, ratePerDay: 150, hours: 1980, customer: 'Raccoon River Events', jobSite: 'West Des Moines — Valley Junction', goesOut: 'Today 2:45 PM' },
];

export interface Delivery { id: string; machine: string; customer: string; destination: string; time: string; driver: string; status: 'Loading' | 'En route' | 'Scheduled' | 'Delivered'; }
export const SEED_DELIVERIES: Delivery[] = [
  { id: 'DEL-1042', machine: 'BL-410 Boom Lift 45ft', customer: 'Capital City Roofing', destination: 'Downtown Des Moines — 6th Ave', time: '1:15 PM', driver: 'M. Torres', status: 'Loading' },
  { id: 'DEL-1043', machine: 'GN-633 Generator 25kVA', customer: 'Raccoon River Events', destination: 'West Des Moines — Valley Junction', time: '2:45 PM', driver: 'J. Miller', status: 'Scheduled' },
  { id: 'DEL-1039', machine: 'TH-097 Telehandler 10k', customer: 'Iowa Ag Builders', destination: 'Grimes — SE 37th St', time: '8:20 AM', driver: 'M. Torres', status: 'Delivered' },
  { id: 'DEL-1044', machine: 'DT-518 Dump Trailer 16ft', customer: 'Saylorville Landscaping', destination: 'Customer pickup', time: '5:00 PM', driver: '—', status: 'Scheduled' },
];

export const CUSTOMERS = [
  { name: 'Heartland Grading LLC', contact: 'D. Whitaker', phone: '(515) 555-0142', openRentals: 2, balance: 1240, since: 2019 },
  { name: 'Prairie Creek Builders', contact: 'S. Nguyen', phone: '(515) 555-0187', openRentals: 1, balance: 0, since: 2021 },
  { name: 'Capital City Roofing', contact: 'R. Alvarez', phone: '(515) 555-0119', openRentals: 1, balance: 640, since: 2018 },
  { name: 'Mid-Iowa Concrete', contact: 'T. Brennan', phone: '(515) 555-0163', openRentals: 3, balance: 2185, since: 2017 },
  { name: 'Iowa Ag Builders', contact: 'K. Petersen', phone: '(515) 555-0128', openRentals: 1, balance: 990, since: 2020 },
  { name: 'Saylorville Landscaping', contact: 'A. Foster', phone: '(515) 555-0174', openRentals: 0, balance: 0, since: 2022 },
];
