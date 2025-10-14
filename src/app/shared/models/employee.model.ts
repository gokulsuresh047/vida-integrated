export type RiskLevel = 'low' | 'medium' | 'high';

export interface Employee {
  id: string;
  name: string;
  department: string;
  riskLevel: RiskLevel;
}
