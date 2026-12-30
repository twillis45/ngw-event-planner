"""A Python copy of the fictional Renna sample (src/data/wandaGoldEvent.js),
trimmed to the fields the privacy tests need. No real people: every name,
address and phone number here is the sample's own invented data.

The private things it carries, on purpose, are the ones the 11/22/2026 audit
(lane E, P0-1 and P0-2) found leaking from the public invite and the family
link: the lodging house address, who stays there, host notes, money in the
checklist, and guest names in the run of show.
"""
import copy

INVITE_CODE = "wanda-invite-code-0000000001"
FAMILY_CODE = "wanda-family-code-00000000000001"

_EVENT = {
    "id": "ev-x-wanda",
    "rsvpCode": INVITE_CODE,
    "familyCode": FAMILY_CODE,
    "name": "Renna’s 50th & 30-Year Army Retirement — Black & Gold",
    "type": "Retirement Party",
    "honoree": "Renna Quill",
    "host": "Renna Quill",
    "date": "2027-03-20",
    "startTime": "18:30",
    "startTimeSource": "host",
    "venue": "Freedom Hall at VFW Post 1847",
    "venueCity": "Upper Marlboro, MD",
    "dressCode": "All black — she’s the only gold in the room",
    "guestCount": 75,
    "guestEstimate": 75,
    "meaning": "the family wants Renna to feel honored, then surprised",
    "lodging": [
        {"id": "ev-x-wanda-lodge-1", "address": "7319 Lanternfern Way, Upper Marlboro, MD",
         "who": "Marcus + Nia + the 2 boys (in from Denver, CO)",
         "notes": "Family stay — arriving 2 days ahead for the presentation + photoshoot."},
        {"id": "ev-x-wanda-lodge-2", "address": "7319 Lanternfern Way, Upper Marlboro, MD",
         "who": "Renna’s Mom (Gloria)", "notes": "Same house as Marcus’s family."},
    ],
    "budget": [
        {"id": "b1", "category": "Venue", "budgeted": 400, "actual": 400, "notes": "Paid."},
        {"id": "b2", "category": "Catering", "budgeted": 1500, "actual": 0,
         "notes": "Buffet for 75 at ~$20/head — cut to the bone to fit the $5,000."},
    ],
    "guests": [
        {"id": "g1", "name": "Rory Quill", "rsvp": "Yes", "meal": "Beef", "plusOne": "",
         "notes": "Husband — arranged the SECRET singer."},
        {"id": "g2", "name": "Gloria (Renna’s Mom)", "rsvp": "Yes", "plusOne": "", "notes": "Staying at 7319."},
        {"id": "g3", "name": "Marcus (brother)", "rsvp": "Yes", "plusOne": "+3 (Nia + 2 boys)",
         "notes": "In from Denver, CO — giving the Army retirement presentation. Family at 7319."},
        {"id": "g4", "name": "Diane (Rory’s Mom) + family", "rsvp": "Yes", "plusOne": "+2"},
        {"id": "g5", "name": "Nessa Ostby", "rsvp": "Yes", "meal": "Vegetarian",
         "notes": "Helping Renna run the day — day-of point person."},
        {"id": "g7", "name": "SFC Boyd + unit", "rsvp": "Maybe"},
        {"id": "g8", "name": "Chaplain Ellis", "rsvp": "Yes", "meal": "Gluten-free"},
        {"id": "g9", "name": "The Church Friends", "rsvp": "Pending"},
    ],
    "vendors": [
        {"id": "v1", "name": "VFW Post 1847 — Freedom Hall", "category": "Venue", "status": "Confirmed",
         "cost": 400, "contact": "Hank Delgado, Post Quartermaster", "phone": "555-0182",
         "notes": "Member rate. Paid in full."},
        {"id": "v2", "name": "Semper Catering Co.", "category": "Catering", "status": "Quoted",
         "cost": 1500, "contact": "Gina Marsh", "phone": "555-0155"},
        {"id": "v4", "name": "DJ Marcus Kane + dance floor", "category": "DJ", "status": "Deposit Paid",
         "cost": 550, "depositAmt": 200, "contact": "Marcus Kane", "phone": "555-0171"},
        {"id": "v8", "name": "Church singer (Rory’s surprise)", "category": "Entertainment",
         "status": "Confirmed", "isInformal": True, "surprise": True},
        {"id": "v9", "name": "Nessa Ostby (day-of helper)", "category": "Helper", "status": "Confirmed",
         "isInformal": True, "contact": "Nessa Ostby",
         "notes": "Not a paid vendor — Renna’s friend helping run the day."},
    ],
    "timeline": [
        {"id": "t1", "task": "Book the pre-event photoshoot friend + confirm the 6-ft print turnaround "
                             "(everything decorative hangs on this)", "done": True, "owner": "Renna"},
        {"id": "t2", "task": "Lock catering — pick Semper vs. the Post kitchen to fit the $5,000, "
                             "then book the open bar (or drop to beer/wine)", "done": False, "owner": "Renna"},
        {"id": "t3", "task": "Book photobooth + night-of photographer, or trim to fit budget",
         "done": False, "owner": "Nessa Ostby"},
        {"id": "t4", "task": "Do the photoshoot at 7319 and ORDER the 6-ft prints (~10 days out so they’re ready)",
         "done": False, "owner": "Renna"},
        {"id": "t5", "task": "Set up the rooms at 7319 for Marcus’s family + Mom (arriving 2 days early)",
         "done": False, "owner": "Rory"},
        {"id": "t6", "task": "Coordinate the secret singer + gold-dress reveal cues with the DJ",
         "done": False, "owner": "Rory", "surprise": True},
        {"id": "t7", "task": "Final headcount to the caterer (~75), confirm run of show, "
                             "all-black dress reminder in the invite", "done": False, "owner": "Nessa Ostby"},
    ],
    "ros": [
        {"id": "r1", "time": "6:30 PM", "label": "Doors — guests in all black; 6-ft prints + memory table on display"},
        {"id": "r2", "time": "6:45 PM", "label": "Renna arrives in Army ceremonial dress"},
        {"id": "r3", "time": "7:00 PM", "label": "Buffet dinner"},
        {"id": "r4", "time": "7:45 PM", "label": "Army retirement presentation — Marcus (brother)"},
        {"id": "r5", "time": "8:15 PM", "label": "SURPRISE: church singer’s dedication (Rory’s doing)", "surprise": True},
        {"id": "r6", "time": "8:30 PM", "label": "Wardrobe change — Renna returns in the gold dress"},
        {"id": "r7", "time": "8:45 PM", "label": "Toast + black-&-gold cake"},
        {"id": "r8", "time": "9:00 PM", "label": "Dance floor opens — DJ + photobooth"},
    ],
}

# Every guest's (and helper's, and vendor contact's) first name, plus the
# plus-one named only in a plus-one note. None of them is the honoree.
GUEST_NAMES = ("Rory", "Gloria", "Marcus", "Nia", "Diane", "Nessa", "Ostby", "Boyd", "Ellis",
               "Hank", "Delgado", "Gina", "Marsh")
PRIVATE_ADDRESS = ("7319", "Lanternfern")


def wanda():
    """A fresh deep copy, so a test can add fields without touching another's."""
    return copy.deepcopy(_EVENT)
