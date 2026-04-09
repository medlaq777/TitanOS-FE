export type TeamStatus = "active" | "inactive";


export type Team = {
  _id: string;
  name: string;
  shortName?: string;
  slogan?: string;
  description?: string;
  logoUrl?: string;
  colors?: string[];
  country?: string;
  city?: string;
  stadium?: string;
  stadiumCapacity?: number;
  founded?: number;
  trophyCount?: number;
  status?: TeamStatus;
  createdAt?: string;
  updatedAt?: string;
};
