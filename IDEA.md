Bachat Bol: the savings-group meeting that keeps its own books
Theme: Livelihoods and small business

1. The problem

In a self-help group (SHG), women pool savings and lend to each other. Every rupee is said aloud, but one person writes it into several books by hand. Most members can't read them, so mistakes go unchecked. Bookkeeping is described as a weak aspect of SHG functioning and is critical to mutual trust among members.


2. Who, where, how often

The users are women SHG members and their one literate bookkeeper. As of November 12, 2026, about 10.13 crore members were in 94.40 lakh SHGs. They meet in a shared space with cash and passbooks, usually weekly or monthly (verify). Errors surface in disputes and in bank loan applications, because the bank approves and disburses based on the SHG's financial statements.


3. The voice-first product
The bookkeeper tells the app the meeting is starting and which group is present.
She speaks each entry as she would normally announce it: deposits, repayments and new loans.
The app reads each entry back aloud. Members can object out loud, and it fixes the entry and logs the correction.
She counts the cash box. The app says what the books expect and names entries to recheck if they differ.
It outputs passbook lines, a voice note of each woman's balance, and the minutes. Paper stays the official record.

4. Why voice comes first
The meeting is already spoken, so nothing changes for the women.
Her hands are busy with cash and passbooks.
Members who can't read a screen can still hear their own entry read back and say if it's wrong. The read-back is the trust mechanism.
Amounts are said in everyday spoken number words, which are awkward to type.

5. Prototype scope (one flow, end to end)
Start the meeting → speak entries (savings, loan repayments, interest, fines, new loans, absences, "everyone else paid 100") → hear each entry read back and correct it by voice → count the cash box and get told which entries to recheck → close the meeting and get passbook lines, each member's balance as a spoken note, and the minutes.

Design rule: the AI only hears. All arithmetic is done by plain, tested code, never by a language model.

Out of scope: accounts, a server-side database, bank integration, multiple groups, printing passbooks.

6. Risks and honest limits
Speech recognition in a noisy meeting room with several voices. Mitigation: the bookkeeper is the main speaker, every entry is read back, and there is a typing fallback.
Names that sound alike (Geeta / Seeta). Mitigation: names are matched against the group's own member list, and the read-back says the name.
It must not replace the paper register, which is what banks and federations accept today. It is a second, spoken check on the paper.
