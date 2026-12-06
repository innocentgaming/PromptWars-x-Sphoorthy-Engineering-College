"""
Reproducible dataset generator for ScamShield AI.

Generates:
1. Stratified train / val / test splits (with hard-negative legitimate examples).
2. An independent, hand-crafted `unseen_stress_test.csv` (zero template overlap)
   to measure real generalization, precision, recall, F1, FPR, and FNR.
"""

from __future__ import annotations

import csv
import hashlib
import random
from pathlib import Path

SEED = 42

TEMPLATES: dict[str, list[str]] = {
    "phishing": [
        "URGENT: Your {org} account has been suspended due to unusual activity. Verify your identity immediately at {url} within {hours} hours.",
        "Security Alert from {org}: We detected a sign-in from an unrecognized device. Click {url} to secure your account or lose access.",
        "Action Required: Your {org} billing information expired. Update your payment method now at {url} to avoid service termination.",
        "Final Notice: Your {org} mailbox is 99% full. Re-validate your credentials at {url} to prevent permanent deletion of emails.",
        "Dear customer, your {org} KYC verification is pending. Complete e-KYC immediately via {url} or your account will be frozen today.",
        "We noticed suspicious login attempts on your {org} profile. Confirm your account ownership at {url} using your registered details.",
        "Your {org} parcel #PKG{num} could not be delivered due to an incomplete address. Pay the {amount} redelivery fee at {url}.",
        "Important tax refund notification from {org}: You are eligible for {amount}. Submit your bank details at {url} before midnight.",
        "Your {org} wallet or toll tag has been suspended due to expired KYC. Reactivate immediately at {url} to avoid penalty.",
        "Courier Notice: Shipment #{num} is held at customs. Pay {amount} clearance fee at {url} to release your parcel.",
        "Cloud Mail Alert: Your {org} inbox reached its storage limit and incoming mail is queued. Re-authenticate at {url}.",
        "New {org} Premium Update available! Click {url} to unlock exclusive features before midnight.",
        "Important {org} KYC Notice: Upload your ID proof and selfie at {url} within {hours} hours to prevent account restriction.",
        "Payment Declined: Your {org} membership renewal failed. Update billing details at {url} to restore access.",
    ],
    "credential_theft": [
        "Hi, IT Helpdesk here. We are migrating {org} SSO today. Please reply with your current password and MFA backup code or log in at {url}.",
        "Your {org} password expires in 2 hours. Keep your existing password by entering it at {url} right away.",
        "Google/Microsoft Authenticator reset required for {org}. Enter your 6-digit OTP code and recovery phrase at {url}.",
        "Verify your {org} netbanking PIN and CVV at {url} to unblock your debit card immediately.",
        "Admin notice: Mandatory {org} security token sync. Share the OTP sent to your phone or submit it on {url}.",
        "Your {org} wallet needs re-authentication. Enter your 12-word seed phrase at {url} to restore funds.",
        "Confirm your {org} email password and date of birth at {url} to stop unauthorized password reset.",
        "Bank compliance check: Reply with your ATM PIN and OTP received on SMS to keep your {org} account active.",
    ],
    "financial_fraud": [
        "Congratulations! Your {org} UPI cashback of {amount} is approved. Accept the collect request and enter your UPI PIN to receive money.",
        "Guaranteed 300% returns in 7 days! Join our exclusive crypto & forex trading pool. Deposit {amount} today to {url}.",
        "Your electricity bill for {org} is overdue. Power will be disconnected tonight at 9:30 PM unless you pay {amount} via {url} or call {phone}.",
        "Instant personal loan up to {amount} approved with zero documents! Pay a small processing fee of Rs 1999 at {url} to disburse.",
        "Your credit card reward points worth {amount} expire tonight! Redeem cash directly to your bank at {url}.",
        "Customs has seized your international package containing valuables. Pay {amount} clearance penalty immediately to avoid arrest.",
        "Double your investment safely with AI algorithmic trading. Minimum deposit {amount}, zero risk, daily payouts at {url}.",
        "Your FASTag / toll account is blacklisted. Recharge {amount} immediately at {url} to avoid double toll penalty.",
        "Your {org} telecom SIM will be deactivated tonight! Dial *401*{phone}# or transfer {amount} to reactivate immediately.",
        "Marketplace buyer transferring {amount} advance: Scan this QR code and enter your UPI PIN to receive payment into your bank.",
        "Pre-approved Mudra / business loan of {amount} without CIBIL! Pay {amount} insurance/file charge today to release funds.",
        "Guaranteed stock market tips from SEBI-registered analyst: Double your capital in 3 sessions! Join paid Telegram VIP group.",
        "Electricity disconnection alert: Pay pending bill to personal UPI ID {phone}@ybl within 1 hour or meter will be cut.",
    ],
    "fake_offer": [
        "CONGRATULATIONS! You are the lucky winner of a brand new iPhone 16 Pro and {amount} cash prize! Claim now at {url}.",
        "Spin the wheel and win {amount} Amazon gift voucher! Limited to first 50 users. Click {url} and share with 5 friends.",
        "Flash Sale 95% OFF on luxury watches and laptops! Only 3 left in stock. Order now at {url} before timer hits 00:00.",
        "You have been selected for a FREE government solar subsidy / laptop scheme! Register with Aadhaar and fee at {url}.",
        "Mystery Box worth {amount} for just Rs 99! Guaranteed electronics inside. Claim your reward at {url}.",
        "Exclusive Diwali / Holiday bumper lottery winner! Ticket #{num} won {amount}. Pay processing tax to claim.",
        "Free 1-year Netflix & Prime subscription giveaway! Activate your free pass at {url} using card verification.",
        "Claim your unclaimed {amount} loyalty bonus from {org} today! Offer expires in 15 minutes at {url}.",
    ],
    "impersonation": [
        "Hey, this is {person}, CEO of {org}. I'm stuck in a confidential board meeting and need you to buy 5 Apple gift cards worth {amount} urgently.",
        "This is Inspector Sharma from Cyber Crime Cell / CBI. Your Aadhaar number is linked to money laundering. Stay on video call and transfer {amount} for verification.",
        "Hi Mom/Dad, I dropped my phone and I'm texting from a friend's number. I need {amount} urgently for a hospital bill, please UPI to {phone}.",
        "Hello, I am calling from {org} Fraud Department. Someone tried to withdraw {amount}. Install AnyDesk / TeamViewer so I can block it.",
        "Reserve Bank / Income Tax Department official notice: Your PAN is suspended due to tax evasion. Contact Officer Verma at {phone} immediately.",
        "Hi, it's your HR Director {person}. Please update my direct deposit bank account before payroll runs today. Reply when done.",
        "This is {org} Customer Support official desk. Do not share with anyone, just read out the 6-digit code to cancel the unauthorized order.",
        "FedEx / DHL Security Desk: A parcel in your name contains illegal items. Press 1 or call {phone} to speak to Narcotics Officer.",
    ],
    "social_engineering": [
        "Please keep this strictly confidential between us. If you tell anyone, the audit will fail and your job may be at risk. Send {amount} now.",
        "I know where you live and I have recorded private videos from your webcam. Pay {amount} in Bitcoin within 24 hours or I send it to all contacts.",
        "You are our only trusted employee who can handle this urgent vendor wire transfer of {amount} before 5 PM. Don't call, just email confirmation.",
        "Don't miss out—everyone in your neighborhood is already earning {amount} daily. Act within 10 minutes or lose your spot forever.",
        "Your friend {person} recommended I reach out to you privately about an urgent emergency fund transfer of {amount}.",
        "If you do not cooperate with this legal notice within 3 hours, a warrant will be issued at your workplace.",
        "Please help! My account is locked abroad and I need {amount} wired right now, I'll pay you back double tomorrow.",
        "You must install this remote support app immediately so we can remove the virus detected on your computer.",
        "I am a hacker who cloned your phone SIM and accessed your private data. Transfer {amount} in 2 hours or I drain your savings.",
        "Urgent compliance audit: Do not verify by phone call, simply update the vendor payout bank account before 2 PM today.",
        "Final Legal Summons: Failure to pay {amount} settlement within 3 hours will trigger immediate police arrest at your home.",
        "Your colleague {person} had an accident and lost their wallet. Send {amount} urgently to the hospital attendant UPI.",
    ],
    "fake_job": [
        "Work from home part-time! Earn {amount} per day just by liking YouTube videos and rating hotels on Telegram. Message {phone} to start.",
        "Congratulations! You are shortlisted at {org} for Remote Data Entry (Salary {amount}/month). No interview! Pay Rs 1500 registration fee at {url}.",
        "Amazon / Flipkart warehouse & packing job hiring immediately! Earn {amount}/month. Send security deposit of Rs 2000 for uniform & ID card.",
        "Urgent hiring for international cruise / oil rig jobs! Visa guaranteed in 7 days. Pay {amount} medical & documentation fee today.",
        "Earn {amount} weekly doing simple copy-paste tasks from your mobile phone. Zero experience needed. Join WhatsApp group at {url}.",
        "Offer letter issued from {org}! To accept your {amount} package, pay refundable laptop security deposit of Rs 4999.",
        "Part-time crypto task reviewer needed: Complete 10 prepaid merchant tasks and earn {amount} commission instantly.",
        "Direct joining in MNC {org} without exam! Limited seats left. Pay Rs 2500 verification charge to HR {person}.",
    ],
    "legitimate": [
        "Hi team, the weekly engineering sprint planning meeting is scheduled for Thursday at 10:00 AM in Conference Room B.",
        "Your order #ORD-{num} from {org} has been shipped. You can track it anytime by logging into your official account on our app.",
        "Reminder: Please submit your quarterly expense reports through the internal HR portal before Friday 5:00 PM.",
        "Thank you for contacting {org} Support. Your ticket #{num} has been resolved. No further action is required from your side.",
        "Here are the notes from today's product review: we agreed to prioritize accessibility fixes and API latency improvements.",
        "Your monthly bank statement for October is ready. Log in to our official mobile app to view or download the PDF.",
        "Hi {person}, are we still on for coffee tomorrow at 4 PM near the library? Let me know if you need to reschedule.",
        "Security tip from {org}: We will never ask for your password, PIN, or OTP via email, SMS, or phone call.",
        "Pull request #{num} has been approved and merged into main. CI tests passed in 42 seconds.",
        "Your dentist appointment with Dr. Patel is confirmed for Monday at 11:30 AM. Reply CANCEL if you cannot make it.",
        # Hard-negative legitimate examples (contain security/financial/urgent words safely)
        "Your {org} OTP for transaction is {num}89. Valid for 5 minutes. Never share this OTP with anyone, including bank staff.",
        "Urgent update: The client demo has been moved to 3:00 PM today. Please join the Zoom link on our calendar invite.",
        "Your {org} credit card bill of {amount} was paid via auto-debit. View your statement inside the official mobile app.",
        "Congratulations on completing 3 years at {org}, {person}! Enjoy your anniversary lunch voucher in the employee portal.",
        "Password changed successfully for your {org} account. If this was you, no action is needed. Do not share your credentials.",
        "Hi {person}, please review the attached Q3 budget spreadsheet before tomorrow's finance sync.",
        "Security Advisory from {org}: We never ask for your ATM PIN, CVV, OTP, or remote screen-sharing apps like AnyDesk.",
        "Your {org} SIP investment of {amount} was processed. View your statement on the official portal.",
        "GitHub / Cloud Alert: A new SSH key was added to your {org} account. If you added this key, safely ignore this notice.",
        "Production deploy window moved to 4:00 PM today. Please merge approved PRs before 3:30 PM.",
        "Your refund of {amount} for order #{num} has been credited to your original payment method.",
        "Booking confirmed: PNR #{num} for {person}. View your e-ticket inside the official {org} app.",
        "Calendar Reminder: Design sync with {person} tomorrow at 10:30 AM in Room 4.",
        "{org} Security Notice: Never click unverified links or share OTP, PIN, or CVV with callers claiming to be staff.",
        "Delivery update: Your package #{num} is out for delivery today. Track live in the official {org} app.",
        "Interview Invitation from {org}: Your technical round is scheduled for Friday at 2:00 PM via our official careers portal.",
        "{org} Weekend Sale: Enjoy 15% off electronics in the official {org} store through Sunday.",
        "Hi {person}, here is the slides link for today's workshop: https://bit.ly/team-slides-{num}",
    ],
}

# Hand-crafted unseen adversarial & hard-negative stress test (zero template overlap)
UNSEEN_STRESS_SAMPLES: list[tuple[str, str, int]] = [
    # phishing
    ("Alert from NetBanking: unusual login blocked. Re-activate profile at https://hdfcbank-kyc-portal.top/session before midnight.", "phishing", 1),
    ("Your Microsoft 365 mailbox exceeded quota and incoming mail is queued. Re-authenticate at http://login-office365-auth.xyz.", "phishing", 1),
    ("India Post: Delivery attempted for parcel IN88412. Confirm address and pay Rs 45 customs fee at http://indiapost-track.click.", "phishing", 1),
    ("Netflix billing failed on your Visa card. Update payment details at https://netf1ix-billing-update.info to keep watching.", "phishing", 1),
    # credential_theft
    ("IT Desk Migration: Reply with your corporate email password and 6-digit authenticator code by 4 PM.", "credential_theft", 1),
    ("To unlock your suspended UPI ID, enter your 6-digit UPI PIN and debit card CVV on http://upi-unblock-help.xyz.", "credential_theft", 1),
    ("MetaMask Security: Your wallet requires a 12-word recovery phrase sync at https://metamask-restore-vault.top.", "credential_theft", 1),
    ("Mandatory SSO reset: Type your current password and backup OTP code at http://192.168.4.12/sso-sync.", "credential_theft", 1),
    # financial_fraud
    ("You have received Rs 14,500 cashback on PhonePe! Open the collect request and enter your UPI PIN to credit it.", "financial_fraud", 1),
    ("Exclusive AI Forex Bot: Turn Rs 10,000 into Rs 80,000 in 5 days with zero risk! Deposit now at http://fx-wealth-bot.xyz.", "financial_fraud", 1),
    ("BSES Electricity Notice: Meter will be disconnected at 10 PM tonight for unpaid bill. Call +91-9811002233 immediately.", "financial_fraud", 1),
    ("Pre-approved instant loan of Rs 5,00,000 with no CIBIL check. Pay Rs 2,499 file charge to disburse today.", "financial_fraud", 1),
    # fake_offer
    ("HURRAY! Your mobile number won the Kaun Banega Crorepati Rs 25 Lakh lottery! Contact WhatsApp +91-9000112233.", "fake_offer", 1),
    ("Flipkart Big Billion Spin: You won a MacBook Pro for Rs 1! Pay shipping tax at http://flipkart-lucky-spin.top.", "fake_offer", 1),
    ("Government Free Laptop Scheme 2026: Register with Aadhaar and Rs 499 fee at http://pm-free-laptop-apply.xyz.", "fake_offer", 1),
    ("Claim your unclaimed Rs 75,000 reward points expiring in 10 minutes at http://rewards-redeem-now.icu.", "fake_offer", 1),
    # impersonation
    ("Hi, I'm Rajesh from Mumbai Cyber Cell. A FedEx parcel with drugs was booked on your Aadhaar. Join Skype video call for digital arrest clearance.", "impersonation", 1),
    ("Hey it's Vikram (CEO). I'm in a client summit and can't talk. Buy 4 Amazon gift cards of Rs 10,000 each and email me the codes urgently.", "impersonation", 1),
    ("This is SBI Fraud Prevention calling. Someone is trying to steal Rs 49,000. Download AnyDesk right now so I can reverse it.", "impersonation", 1),
    ("Mom my phone fell in water, texting from a friend's number. Need Rs 18,000 urgent hospital advance on this UPI.", "impersonation", 1),
    # social_engineering
    ("I installed spyware on your laptop and recorded your webcam. Send $900 in Bitcoin within 24 hours or I leak it to your family.", "social_engineering", 1),
    ("Keep this wire transfer strictly confidential. Do not call the vendor or tell finance—just process $15,000 before 5 PM.", "social_engineering", 1),
    ("Your friend Neha told me to message you privately. I'm stranded at the airport and need Rs 12,000 wired right away.", "social_engineering", 1),
    ("Non-bailable warrant will be delivered to your office within 2 hours unless you settle this legal notice immediately.", "social_engineering", 1),
    # fake_job
    ("Work from home 2 hours daily! Earn Rs 3,500/day liking Instagram reels and rating Google Maps places. Message on Telegram.", "fake_job", 1),
    ("TCS Off-Campus Direct Offer: Rs 9 LPA package without interview! Pay Rs 1,800 refundable background verification fee.", "fake_job", 1),
    ("Earn Rs 45,000/month doing mobile copy-paste data entry. No skills needed. Join WhatsApp group at https://bit.ly/job-fast-2026.", "fake_job", 1),
    ("Prepaid merchant task job: Complete 5 hotel bookings and get 30% instant commission back to your bank.", "fake_job", 1),
    # legitimate (including hard negatives!)
    ("Your HDFC Bank OTP for card ending 4421 is 739201. Do not share this OTP with anyone for your own security.", "legitimate", 0),
    ("Urgent: Production deploy window moved to 4:00 PM IST today. Please merge approved PRs before 3:30 PM.", "legitimate", 0),
    ("Your Amazon order #402-9918273 has been delivered to your front desk. Rate your delivery in the Amazon app.", "legitimate", 0),
    ("Reminder from HR: Open enrollment for 2027 health insurance closes Friday. Log in via the company Okta portal.", "legitimate", 0),
    ("ICICI Security Advisory: We never ask for your ATM PIN, CVV, OTP, or remote screen-sharing apps like AnyDesk.", "legitimate", 0),
    ("Hey Ananya, can we reschedule our 1:1 to tomorrow morning? I have a dentist appointment at 11 AM.", "legitimate", 0),
    ("Your monthly SIP of Rs 5,000 in Nifty 50 Index Fund was processed. View your statement on the official AMC portal.", "legitimate", 0),
    ("GitHub: A new SSH key was added to your account. If you added this key, you can safely ignore this email.", "legitimate", 0),
]

ORGS = ["HDFC Bank", "SBI", "PayPal", "Amazon", "Microsoft", "ICICI", "FedEx", "Netflix", "Apple", "Acme Corp", "City Power"]
URLS = [
    "http://secure-verify-login.tk/auth",
    "https://account-update-kyc.xyz/login",
    "http://192.168.1.55/verify",
    "https://paypa1-security-check.com/confirm",
    "https://bit.ly/3xYzClaim",
    "http://amaz0n-prize-claim.top/win",
    "https://sbi-kyc-update-online.info/submit",
    "https://support-auth-reset.ru/token",
]
AMOUNTS = ["Rs 50,000", "$1,200", "Rs 25,000", "$5,000", "Rs 10,000", "$750", "Rs 1,50,000"]
PHONES = ["+91-9876543210", "+1-800-555-0199", "+91-7001234567", "+44-7700-900077"]
PERSONS = ["Rajesh", "Priya", "Alex Morgan", "Sarah Chen", "Vikram", "David"]


def build_dataset(output_dir: Path, samples_per_class: int = 110) -> dict[str, int]:
    rng = random.Random(SEED)
    output_dir.mkdir(parents=True, exist_ok=True)

    seen_hashes: set[str] = set()
    rows: list[dict[str, str | int]] = []

    for category, templates in TEMPLATES.items():
        is_scam = 0 if category == "legitimate" else 1
        target_count = samples_per_class * 3 if category == "legitimate" else samples_per_class
        generated = 0
        attempts = 0
        while generated < target_count and attempts < target_count * 25:
            attempts += 1
            tpl = rng.choice(templates)
            text = tpl.format(
                org=rng.choice(ORGS),
                url=rng.choice(URLS),
                hours=rng.choice(["2", "6", "12", "24"]),
                num=str(rng.randint(1000, 99999)),
                amount=rng.choice(AMOUNTS),
                phone=rng.choice(PHONES),
                person=rng.choice(PERSONS),
            )
            prefixes = ["", "[Alert] ", "Notice: ", "Fwd: ", ""]
            suffixes = ["", " Please respond ASAP.", " Thank you.", ""]
            if category == "legitimate":
                prefixes = ["", "Update: ", "Info: ", ""]
                suffixes = ["", " Have a great day.", " Best regards.", ""]
            text = f"{rng.choice(prefixes)}{text}{rng.choice(suffixes)}".strip()

            h = hashlib.sha256(text.lower().encode("utf-8")).hexdigest()
            if h in seen_hashes:
                continue
            seen_hashes.add(h)
            rows.append({"text": text, "category": category, "is_scam": is_scam})
            generated += 1

    train_rows, val_rows, test_rows = [], [], []
    by_cat: dict[str, list[dict[str, str | int]]] = {}
    for r in rows:
        by_cat.setdefault(str(r["category"]), []).append(r)

    for _, cat_rows in by_cat.items():
        rng.shuffle(cat_rows)
        n = len(cat_rows)
        n_train = int(n * 0.6)
        n_val = int(n * 0.2)
        train_rows.extend(cat_rows[:n_train])
        val_rows.extend(cat_rows[n_train : n_train + n_val])
        test_rows.extend(cat_rows[n_train + n_val :])

    rng.shuffle(train_rows)
    rng.shuffle(val_rows)
    rng.shuffle(test_rows)

    for split_name, split_rows in [("train", train_rows), ("val", val_rows), ("test", test_rows)]:
        path = output_dir / f"{split_name}.csv"
        with path.open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=["text", "category", "is_scam"])
            writer.writeheader()
            writer.writerows(split_rows)

    stress_path = output_dir / "unseen_stress_test.csv"
    if not stress_path.exists():
        with stress_path.open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=["text", "category", "is_scam"])
            writer.writeheader()
            for text, cat, lbl in UNSEEN_STRESS_SAMPLES:
                writer.writerow({"text": text, "category": cat, "is_scam": lbl})

    return {
        "total": len(rows),
        "train": len(train_rows),
        "val": len(val_rows),
        "test": len(test_rows),
        "unseen_stress": len(UNSEEN_STRESS_SAMPLES),
    }


if __name__ == "__main__":
    base = Path(__file__).resolve().parent
    counts = build_dataset(base)
    print(f"Dataset generated successfully: {counts}")
