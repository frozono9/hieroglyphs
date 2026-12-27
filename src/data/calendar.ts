// «Comprimidos» that also come out in Hoy, once the ones of the magazines have had their day.
// The calendar counts positions, so only ever add at the end: moving one would change published days.
export const longerYear = [
  3029, 3632, 3257, 3266, 3261, 3654, 3317, 3643, 3199, 3203, 3173, 3089,
  3692, 3689, 3362, 3318, 3121, 3290, 3380, 3065, 3214, 3192, 3576, 3614,
  3141, 3589, 3162, 3517, 3418, 3093, 3113, 3414, 3134, 3572, 3554, 3083,
  3005, 3336, 3260, 3660, 3462, 3009, 3019, 3210, 3521, 3369, 3055, 3164,
  3623, 3590, 3252, 3615, 3567, 3143, 3191, 3219, 3222, 3390, 3503, 3200,
  3241, 3500, 3679, 3665, 3236, 3381, 3165, 3728, 3176, 3691, 3178, 3124,
  3656, 3507, 3001, 3281, 3603, 3008, 3314, 3227, 3480, 3185, 3431, 3061,
  3144, 3125, 3657, 3451, 3688, 3456, 3053, 3088, 3059, 3300, 3298, 3335,
  3042,
];
/** Who takes the day of each one taken out, so that no other day moves. */
export const standIns: Record<string, number> = { 398: 3684, 434: 3197, 482: 3686, 879: 3625, 887: 3694, 917: 3448, 929: 3562, 987: 3633, 998: 3648 };
