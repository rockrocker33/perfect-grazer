export interface Achievement {
    id: string;
    title: string;
    description: string;
    icon?: string; // Optional icon path or Lucide component name
}

export const ACHIEVEMENTS: Achievement[] = [
    {
        id: 'ACH_FIRST_DEATH',
        title: 'Bon voyage!',
        description: 'Experience your first Game Over.' // 第一次 Game Over
    }
];

// Helper to get achievement by ID
export const getAchievement = (id: string) => ACHIEVEMENTS.find(a => a.id === id);
