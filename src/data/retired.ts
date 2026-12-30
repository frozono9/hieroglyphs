// Taken out by the author in the review of December 2026. Their places in ladder.ts stay, since
// they say what each win opened. In Hoy another one takes the day (see historical.ts).
export const dropped = new Set([2033, 879, 929, 917, 987, 998, 3020, 3398, 3539, 3541, 3564, 3650,
  434, 3168, 3206, 3215, 3229, 3233, 3348,
  3004, 3154, 3510, 3537, 3546, 3670, 3680,
  482, 3167, 3174, 3217, 3232, 3242, 3267, 3324, 3349,
  398, 3181, 3220, 3221, 3230, 3306, 3342, 3393, 3471, 3489, 3540,
  887, 3166, 3170, 3415, 3559,
  367, 884, 969, 996, 1011, 3184, 3186, 3239, 3296, 3311, 3350, 3386, 3409, 3421, 3494, 3612,
  3107, 3155, 3319, 3340, 3394, 3477,
  397, 931, 3016, 3095, 3225, 3265, 3279, 3309, 3355, 3407, 3436, 3466, 3476, 3524, 3573, 3587]);

// Left out of the game on purpose: sayings nobody uses today, and words so rare
// that reading the drawing well does not tell you the answer. Their lines stay in
// the anthology, so removing a number here brings the puzzle back.
export const retired = new Set([
  // Forgotten sayings.
  928, 944, 948, 950, 957, 958, 962, 966, 968, 984, 988, 990, 992, 994, 995, 1002, 1005, 1006, 1012, 1014,
  1016, 1017, 1018, 1019, 1021, 1023, 1026, 1029, 1030, 1032, 1033,
  // Cerote, Matacán, Teodomira, Coselete, Redoma, Desiderata, Cortejarena,
  // Madrépora, Majagranzas, Solaz, Silvela, Timorata, Teodora y Adela.
  858, 934, 469, 467, 874, 485, 936, 480, 938, 926, 876, 437, 919,
]);
