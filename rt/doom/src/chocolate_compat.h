// What i_oplmusic.c and midifile.c, taken from Chocolate Doom 3.1.1, expect and doomgeneric lacks.
#ifndef CHOCOLATE_COMPAT_H
#define CHOCOLATE_COMPAT_H
#include <stdio.h>
#define PACKED_STRUCT(...) struct __VA_ARGS__ __attribute__((packed))
#define SDL_SwapBE16(x) __builtin_bswap16(x)
#define SDL_SwapBE32(x) __builtin_bswap32(x)
#define M_fopen fopen
#define M_remove remove
#define I_Realloc realloc
typedef enum { opl_doom1_1_666, opl_doom2_1_666, opl_doom_1_9 } opl_driver_ver_t;
#endif
