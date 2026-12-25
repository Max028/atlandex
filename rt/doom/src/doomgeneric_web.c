// Platform layer for the browser (Atlandex, 2026): screen, keys, time and sound effects go through
// functions imported from doom.js. Added to doomgeneric; GPL 2, like the rest.
#include <stdlib.h>
#include "config.h"
#include "doomgeneric.h"
#include "deh_str.h"
#include "i_sound.h"
#include "m_misc.h"
#include "w_wad.h"
#include "z_zone.h"

#define JS(name) __attribute__((import_module("dg"), import_name(name)))
JS("frame") void js_frame(const void *rgba);
JS("now") uint32_t js_now(void);
JS("key") int js_key(void);
JS("sound") void js_sound(int id, const void *samples, int len, int rate, int channel, int vol, int sep);
JS("params") void js_params(int channel, int vol, int sep);
JS("stop") void js_stop(int channel);
JS("playing") int js_playing(int channel);

static uint8_t rgba[DOOMGENERIC_RESX * DOOMGENERIC_RESY * 4];

void DG_Init(void) {}
void DG_SleepMs(uint32_t ms) { (void)ms; }  // never waits: doom.js calls the game once per tic
uint32_t DG_GetTicksMs(void) { return js_now(); }
void DG_SetWindowTitle(const char *title) { (void)title; }

void DG_DrawFrame(void)
{
    for (int i = 0; i < DOOMGENERIC_RESX * DOOMGENERIC_RESY; i++) {
        uint32_t p = DG_ScreenBuffer[i];
        rgba[4 * i] = p >> 16; rgba[4 * i + 1] = p >> 8; rgba[4 * i + 2] = p; rgba[4 * i + 3] = 255;
    }
    js_frame(rgba);
}

int DG_GetKey(int *pressed, unsigned char *key)  // 0 = none, else pressed << 8 | key
{
    int k = js_key();
    if (!k) return 0;
    *pressed = k >> 8; *key = k & 255;
    return 1;
}

int use_libsamplerate = 0;          // settings of the SDL module, still read by i_sound.c
float libsamplerate_scale = 0.65f;

static boolean prefix;
static boolean s_init(boolean p) { prefix = p; return true; }
static void s_none(void) {}
static int s_lump(sfxinfo_t *s)
{
    char name[9];
    if (s->link) s = s->link;
    M_snprintf(name, sizeof name, prefix ? "ds%s" : "%s", DEH_String(s->name));
    return W_GetNumForName(name);
}
static int s_start(sfxinfo_t *s, int channel, int vol, int sep)
{
    byte *d = W_CacheLumpNum(s->lumpnum, PU_STATIC);
    int size = W_LumpLength(s->lumpnum);
    int len = size < 8 ? 0 : d[4] | d[5] << 8 | d[6] << 16 | d[7] << 24;
    boolean ok = size >= 8 && d[0] == 3 && d[1] == 0 && len > 48 && len <= size - 8;
    // DMX sound: 8 bytes of header, then unsigned 8-bit samples with 16 padding bytes at each end
    if (ok) js_sound(s->lumpnum, d + 24, len - 32, d[2] | d[3] << 8, channel, vol, sep);
    W_ReleaseLumpNum(s->lumpnum);
    return ok ? channel : -1;
}
static boolean s_playing(int channel) { return js_playing(channel); }
static void s_cache(sfxinfo_t *s, int n) { (void)s; (void)n; }
static snddevice_t devices[] = { SNDDEVICE_SB };
sound_module_t DG_sound_module = { devices, 1, s_init, s_none, s_lump, s_none, js_params, s_start, js_stop, s_playing, s_cache };

__attribute__((export_name("start"))) void web_start(int rate)  // 0 = no sound at all
{
    static char *argv[] = { "doom", "-iwad", "freedoom1.wad", "-mb", "16", "-nosound", NULL };
    if (rate) snd_samplerate = rate;
    doomgeneric_Create(rate ? 5 : 6, argv);
}
__attribute__((export_name("tick"))) void web_tick(void) { doomgeneric_Tick(); }
