// AdLib music for the browser (Atlandex, 2026): replaces the opl.c and opl_sdl.c of Chocolate Doom.
// doom.js asks for samples a little ahead of time; music events fire at the exact sample they belong to.
// OPL_InitRegisters is Chocolate Doom's. GPL 2.
#include "opl.h"
#include "opl3.h"
#include "opl_queue.h"

#define MAX_SAMPLES 4096

static opl3_chip chip;
static opl_callback_queue_t *queue;
static uint64_t now_us, pause_us;   // music time, and how much of it was spent paused
static uint64_t samples;            // since OPL_Init: now_us comes from here, so it never drifts
static unsigned int rate = 44100;
static int paused;

opl_init_result_t OPL_Init(unsigned int port_base)
{
    (void)port_base;
    if (!queue) queue = OPL_Queue_Create();
    OPL3_Reset(&chip, rate);
    return OPL_INIT_OPL2;
}
void OPL_Shutdown(void) { if (queue) OPL_Queue_Clear(queue); }
void OPL_SetSampleRate(unsigned int r) { rate = r; }
void OPL_WriteRegister(int reg, int value) { OPL3_WriteRegBuffered(&chip, reg, value); }
void OPL_SetCallback(uint64_t us, opl_callback_t callback, void *data) { OPL_Queue_Push(queue, callback, data, now_us - pause_us + us); }
void OPL_ClearCallbacks(void) { OPL_Queue_Clear(queue); }
void OPL_AdjustCallbacks(float factor) { OPL_Queue_AdjustCallbacks(queue, now_us - pause_us, factor); }
void OPL_Lock(void) {}              // one thread: nothing to lock
void OPL_Unlock(void) {}
void OPL_SetPaused(int p) { paused = p; }

// Renders n stereo samples (at most MAX_SAMPLES) and returns them.
__attribute__((export_name("music"))) const Bit16s *web_music(unsigned int n)
{
    static Bit16s out[MAX_SAMPLES * 2];
    unsigned int done = 0;

    if (!queue || n > MAX_SAMPLES) return 0;
    while (done < n) {
        uint64_t k = n - done;
        if (!paused && !OPL_Queue_IsEmpty(queue)) {
            uint64_t due = OPL_Queue_Peek(queue) + pause_us, until = due > now_us ? ((due - now_us) * rate + OPL_SECOND - 1) / OPL_SECOND : 0;
            if (until < k) k = until;
        }
        OPL3_GenerateStream(&chip, out + done * 2, k);
        done += k; samples += k;
        uint64_t t = samples * OPL_SECOND / rate;
        if (paused) pause_us += t - now_us;
        now_us = t;
        opl_callback_t call; void *data;
        while (!paused && !OPL_Queue_IsEmpty(queue) && now_us + 1 >= OPL_Queue_Peek(queue) + pause_us && OPL_Queue_Pop(queue, &call, &data)) call(data);
    }
    return out;
}

void OPL_InitRegisters(int opl3)
{
    int r;

    // Initialize level registers

    for (r=OPL_REGS_LEVEL; r <= OPL_REGS_LEVEL + OPL_NUM_OPERATORS; ++r)
    {
        OPL_WriteRegister(r, 0x3f);
    }

    // Initialize other registers
    // These two loops write to registers that actually don't exist,
    // but this is what Doom does ...
    // Similarly, the <= is also intenational.

    for (r=OPL_REGS_ATTACK; r <= OPL_REGS_WAVEFORM + OPL_NUM_OPERATORS; ++r)
    {
        OPL_WriteRegister(r, 0x00);
    }

    // More registers ...

    for (r=1; r < OPL_REGS_LEVEL; ++r)
    {
        OPL_WriteRegister(r, 0x00);
    }

    // Re-initialize the low registers:

    // Reset both timers and enable interrupts:
    OPL_WriteRegister(OPL_REG_TIMER_CTRL,      0x60);
    OPL_WriteRegister(OPL_REG_TIMER_CTRL,      0x80);

    // "Allow FM chips to control the waveform of each operator":
    OPL_WriteRegister(OPL_REG_WAVEFORM_ENABLE, 0x20);

    if (opl3)
    {
        OPL_WriteRegister(OPL_REG_NEW, 0x01);

        // Initialize level registers

        for (r=OPL_REGS_LEVEL; r <= OPL_REGS_LEVEL + OPL_NUM_OPERATORS; ++r)
        {
            OPL_WriteRegister(r | 0x100, 0x3f);
        }

        // Initialize other registers
        // These two loops write to registers that actually don't exist,
        // but this is what Doom does ...
        // Similarly, the <= is also intenational.

        for (r=OPL_REGS_ATTACK; r <= OPL_REGS_WAVEFORM + OPL_NUM_OPERATORS; ++r)
        {
            OPL_WriteRegister(r | 0x100, 0x00);
        }

        // More registers ...

        for (r=1; r < OPL_REGS_LEVEL; ++r)
        {
            OPL_WriteRegister(r | 0x100, 0x00);
        }
    }

    // Keyboard split point on (?)
    OPL_WriteRegister(OPL_REG_FM_MODE,         0x40);

    if (opl3)
    {
        OPL_WriteRegister(OPL_REG_NEW, 0x01);
    }
}
