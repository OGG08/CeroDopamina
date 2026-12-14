import { LevelDefinition, MissionDefinition, RewardItem } from '../types/game';

export const DAYS_OF_WEEK = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'] as const;

export const WEEKLY_MAX_XP = 56;
export const WEEKLY_TARGET_XP = 51; // 90% de 56 XP
export const DAILY_MAX_XP = 8;
export const STREAK_BONUS_XP = 5;
export const PENALTY_XP = 5;

export const LEVELS: LevelDefinition[] = [
  { level: 1, name: 'Despertar', minXp: 0, maxXp: 13, tagline: 'Rompiendo el piloto automático' },
  { level: 2, name: 'Disciplina', minXp: 14, maxXp: 27, tagline: 'Menos impulso, más enfoque' },
  { level: 3, name: 'Control', minXp: 28, maxXp: 41, tagline: 'El móvil ya no manda' },
  { level: 4, name: 'Reconexión', minXp: 42, maxXp: 55, tagline: 'Presencia real en pareja' },
  { level: 5, name: 'Maestros', minXp: 56, maxXp: 999, tagline: 'Dopamina limpia al 100%' },
];

export const MISSIONS: MissionDefinition[] = [
  {
    id: 'digital',
    title: 'Control digital',
    shortTitle: '≤ 2h móvil',
    requirement: '≤ 2h de móvil (captura de Bienestar Digital / Tiempo de uso)',
    xp: 2,
    icon: 'Smartphone',
  },
  {
    id: 'food',
    title: 'Alimentación consciente',
    shortTitle: 'Sin móvil',
    requirement: 'Comida sin móvil ni pantallas',
    xp: 1,
    icon: 'Utensils',
  },
  {
    id: 'movement',
    title: 'Movimiento y productividad',
    shortTitle: 'Actividad',
    requirement: 'Actividad física o tarea útil del día',
    xp: 1,
    icon: 'Dumbbell',
  },
  {
    id: 'growth',
    title: 'Desarrollo personal',
    shortTitle: 'Leer/Aprender',
    requirement: 'Leer o aprender algo nuevo',
    xp: 1,
    icon: 'BookOpen',
  },
  {
    id: 'couple',
    title: 'Conexión en pareja',
    shortTitle: '≥ 30m juntos',
    requirement: '≥ 30 min juntos sin pantallas',
    xp: 2,
    icon: 'Heart',
  },
  {
    id: 'reflection',
    title: 'Reflexión nocturna',
    shortTitle: 'Reflexión',
    requirement: 'Responder preguntas de cierre del día',
    xp: 1,
    icon: 'Moon',
  },
];

export const GAME_RULES: string[] = [
  'TikTok, Instagram, YouTube y videojuegos en solitario están prohibidos.',
  'WhatsApp solo para lo estrictamente necesario.',
  'Toda casilla requiere foto o captura de prueba para validar los XP.',
  '+5 XP de bonus por racha si cumples los 7 días de la semana sin faltas.',
  '-5 XP de penalización si falta prueba o tu pareja reporta prueba inválida.',
];

export const DEFAULT_REWARDS: Omit<RewardItem, 'id' | 'room_code'>[] = [
  {
    title: 'Cita especial',
    description: 'Plan romántico elegido por ambos sin mirar el reloj ni el móvil.',
    is_custom: false,
    claimed_week: null,
  },
  {
    title: 'Actividad nueva',
    description: 'Probar algo diferente juntos: bolera, ruta, taller, escape room...',
    is_custom: false,
    claimed_week: null,
  },
  {
    title: 'Cena o plan especial',
    description: 'Cena favorita o escapada de fin de semana para celebrar el 90%.',
    is_custom: false,
    claimed_week: null,
  },
];
