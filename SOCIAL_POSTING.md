# Optional Social Posting Pack — Caption, Description & Hashtags

At intake every skill asks (**Step 2.1 #7**):

> “Do you want a social posting pack for publishing the video — **post caption**, **longer description**, and/or **hashtags**? (optional — none by default)”

> **Note:** on-screen subtitles/caption styling is **always** part of the video style (see each skill's caption pillar). This pack is the **post copy** that goes around the uploaded video.

If requested, the agent drafts the pack after title/script approval (or at final handoff), lets the user edit it cheaply in text, and saves the approved copy to `social-posting.md` in the project folder (optionally `social-posting.json`). Nothing is ever auto-posted.

---

## What's in the pack

### 1. Post caption (1–2 lines)
Hook + payoff + CTA in the user's language and brand tone. Must agree with the approved script and CTA keyword.

```text
She texted two clinics. Only one answered — and booked her in at 10:00 AM the next day. 🦷🤖
Comment READY and we'll set it up for your clinic.
```

Platform preview limits:
| Platform | Recommended post caption length |
|---|---|
| Instagram / Facebook | hook + CTA in the first ≈125 characters (expandable after “more”) |
| TikTok | ≈150 characters visible preview; short + conversational |
| YouTube Shorts | title ≤100 characters; description up to 5,000 characters |
| X / Twitter | ≤280 characters |
| LinkedIn | first 2 lines (≈140–200 characters) before “see more” |

### 2. Description (2–4 short paragraphs, optional headline)
- One-line value statement.
- Key steps / what viewers will learn (mirroring the beat spine).
- CTA (comment keyword / book a demo / link) + handle/website.
- Required disclosures (e.g. “Includes AI-generated voiceover/illustrations”, paid partnership label `#ad` if applicable).
- Keep it searchable and human — no keyword stuffing, no fake urgency, no invented claims.

### 3. Hashtags (mix of broad / niche / branded)
- 2–3 broad tags (e.g. `#dentalclinic`, `#aiautomation`)
- 3–6 niche tags (e.g. `#dentalpracticegrowth`, `#whatsappautomation`)
- 1–2 branded tags (`#YourBrand`, `#BrightSmileDental`)
- Platform-appropriate count: X / YouTube Shorts 3–5, Instagram / TikTok 5–10, Facebook 1–3, LinkedIn 3–5.
- No banned/spam/misleading tags; verify tags actually describe the content; keep them in the user's language/market when asked.

---

## Project files

```json
// project.json (excerpt)
{
  "social_pack": { "caption": true, "description": true, "hashtags": true }
}
```

```markdown
<!-- social-posting.md -->
# Social Posting Pack — "How Dental Clinics Book Patients on WhatsApp with an AI Agent"

## Caption
She texted two clinics. Only one answered — and booked her in for 10:00 AM the next day. 🦷🤖
Comment READY and we'll set it up for your clinic.

## Description
Missed messages after closing hours are missed bookings. This 60-second walkthrough shows how an AI front desk answers every WhatsApp enquiry, checks your live calendar, books the slot, collects a deposit and sends reminders — automatically.

What you'll see:
• A patient says hi — and gets real service buttons
• Live availability + one-tap deposit
• The clinic calendar updates itself
• Reminders and reschedules in the same chat

Want this for your clinic? Comment READY and we'll set it up. Follow for more practical AI workflows.

*Includes AI-generated narration and visuals. Demo prices are illustrative.*

## Hashtags
#dentalclinic #dentalpractice #whatsappautomation #aifrontdesk #aiautomation #patientbooking #smilecare #YourBrand
```

---

## Requirements & rules for every skill
- **Ask, don't assume:** the pack is optional; skip when the user says none/no answer. Ask separately which pieces they want (caption / description / hashtags) and for which platform(s).
- **After approval:** present the draft in chat; let the user edit wording/count/tags; save only approved copy.
- **Consistency:** match the approved title, script, brand-kit CTA keyword, language and tone; keep illustrative figures clearly illustrative; never claim guaranteed outcomes.
- **Handoff (Stage 6):** deliver the approved pack together with the MP4 (`social-posting.md` or pasted in chat), plus the brand-kit slug and visual treatment if applicable.
- **Never auto-post** or connect accounts without explicit user action outside the skill.
- **Do not** use banned, irrelevant or misleading hashtags, fake testimonials/stats, or omit required ad/AI-generated disclosures.
