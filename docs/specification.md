# Specification

First version, written on 2026-12-31, to be read and corrected by Axel. What is decided is written plainly. What was
added while writing, and still needs a yes, is marked **(proposal)**. The reasons are in
[the research](research/01-idea/idea.md).

## 1. The need

Parents want children to help at home without arguing every evening, and to learn how to handle money. Children want to
see what they have, and what they can get with it. The app is open to several families, each with its own chores, prices
and rewards, and none sees another.

**It has to stay useful when the children never touch it.** Ticking a chore takes a parent two taps from the home
screen: if it takes longer, the app will not last a month.

## 2. The family

- **Adults** sign in with a Google account. **Anyone can create an account**, and one or several families with it. Each
  family has a name, a nickname rather than the last name.
- An adult invites the others with a link, family by family. The link works once, for a week. An adult can be in several
  families, for example a grandparent, and goes from one to the other. In a family, all adults have the same rights:
  confirm, credit, change prices, pay pocket money. The history says who did what.
- **Children** are a first name and an avatar: no account, no e-mail address, no password, no last name.
- **Devices** are linked to the family by an adult. The new device shows a QR code, and the adult scans it with their
  phone, already signed in. A linked device shows either all the children (shared screen) or only one (their own
  tablet or phone).
- On a shared screen, a child touches their avatar and types a short code, so that a brother or sister does not answer
  for them.
- **A shared screen shows the goBilles and the euros of every child.** The code is only needed to act: saying a chore is
  done, or asking for something. A family that prefers can hide the euros there **(proposal)**.
- An adult can unlink a device at any time **(proposal)**.

## 3. Chores

### Daily chores and extras

| | Daily chore | Extra |
|---|---|---|
| Example | Setting the table | Washing the car |
| Earns | A bonus, if the goal of the week is reached | Its price, each time |
| Set by the adults | Goal per child, bonus | Price |

- **Two steps in a goal**: a small bonus at the first (3 times), the full bonus at the second (5 times). The full bonus
  replaces the small one. With all or nothing, a child who can no longer succeed on Thursday stops.
- **Goals must fit in the week.** Three children who must each set or clear the table 5 times need 15 occasions, and 7
  dinners give 14. Each chore has a number of times it can be done in a week, and the app warns the adult when the goals add up
  to more, at the bottom of the catalogue, folded.
- **A paused week** for a child (shared custody, holidays, illness): the goals do not count, and nothing is lost. Extras
  still earn **(proposal)**.
- The week runs from Monday to Sunday **(proposal)**.

### From "I did it" to the goBilles

1. The child says it is done, on the shared screen, on their own device, or on a parent's phone in child mode.
2. An adult confirms or refuses. Everything that is waiting can be confirmed in one go.
3. An extra is credited at once. A daily chore moves the goal forward, and the bonus is credited as soon as a step is
   reached.

An adult who ticks a chore directly has nothing to confirm. Each button says what the chore is worth: its price,
or how far the goal is from its next bonus. They can also add one goBille or take one away by hand.

**A mistake can be taken back** the same day: what the adult just noted has an "Annuler" next to it, and the page lists
what counts today for the child. The goal goes back one step, and what the chore earned leaves the flask, unless it is
spent already.

**When it goes wrong**, an adult takes goBilles away: 1, 3 or 5, for something silly, a tantrum or a bad mark. Never more
than the child has free: what is set aside for a reward stays. The reason is written in the history of the bank.

A child can say once a day that a daily chore is done, and twice when the week has two occasions a day, like the table:
they set it, then clear it. What they said yesterday and nobody answered yet does not keep them from saying it today.

**(proposal)**

- A chore counts for the day it was done, not the day it was confirmed: a busy parent does not make a child lose their
  bonus.
- A refusal takes nothing away: the chore does not count, that is all. The adult may add a word.
- When two adults answer at the same time, the first answer stands.

## 4. The goBilles

- Each child has a balance and a history.
- **What is earned stays earned**: goBilles are never taken away as a punishment. An adult can correct a mistake, and the
  correction shows in the history **(proposal)**.
- They are never changed into euros, nor bought with euros, and they cannot be borrowed.
- A family can rename its currency. The default is goBilles.

## 5. Rewards

The family's shop holds the rewards the adults picked or added: a name, an icon, a price and, if they wish, a limit per
day or per week.

1. The child asks for a reward they can afford. Its price is set aside.
2. An adult accepts: the price is spent. Or refuses: the child gets it back in full.
3. For a reward that lasts (console, screen), a timer starts when it is accepted, and the end is announced on the screen
   and to the adults.

**(proposal)**

- For something to plan, like a sleepover, the adult can accept with a date.
- The child can withdraw a request that has no answer yet.

## 6. The catalogue

- **A large base catalogue** of daily chores, extras and rewards, with their prices: see [catalogue.md](catalogue.md). A
  new family starts with a short selection already switched on, and picks more from the rest.
- **Everything can be changed**: an adult edits a name, an icon, a goal, a price or a limit, switches off what the family
  does not use, and adds their own chores and rewards.
- **All the prices on one screen**: the rewards, the goals or the extras, the cheapest first, each with a bar as long as its
  price, and the ideas of the base catalogue among them. Touching a line shows how far each other one is from it; its price
  can then be changed, and the line moves to its new place at once. A goal shows its two bonuses, the small one and the
  full one, and both can be changed.
- **A month of goals has a target**: what a child earns when they reach them all, 40 goBilles unless the family chooses
  another number. That is 10 a week, a month being four weeks. The page of prices shows the total of each child next to it,
  while a bonus changes or a goal is added, and can bring all the chores to the target at once: the child who can earn the
  most with their goals earns exactly that, and the extras follow in the same proportion. A goal that becomes worth 1 keeps
  its full bonus only. The price of a reward is also given in days, weeks or months of goals.
- **Changing a price** counts from then on: what was already earned or asked for keeps its price **(proposal)**.

### Ideas from other families

An adult can look through the catalogues of other families, made anonymous, and copy what they like into their own.

**(proposal)**

- **Sharing is a choice**, off by default. Looking does not require sharing.
- **Only the lines are shared**: name, icon, goal, price, limit. Never the family, the children, or what they did.
- **A name typed by hand can give someone away** ("going to Grandma Jo's"). The adult sees exactly what will be shared and
  ticks it line by line. Lines of the base catalogue whose name was not changed carry no such risk.
- **Someone reads the new names before other families see them**, since anyone could write anything in an app that
  children look at.
- **Each family has its own scale.** A copied line shows its price beside that of an hour of console in the same
  catalogue, so that the adult can adapt it.
- It comes after the first version: it needs families who share.

## 7. Pocket money

Each child has an account in euros, kept by the parents. The app moves no real money: it says what the parents hold for
the child.

- **Pocket money** is added on its own, with an amount and a pace: every month or every week.
- **Other lines** are added by hand: a birthday gift, something bought by a parent, cash handed over. A family that gives
  cash each month writes it down, and the balance goes back to zero.
- **Savings**: the child chooses something to save for, with its price, and puts part of the balance aside in a chest. An
  adult opens the chest when the goal is reached, or before if the child changes their mind **(proposal)**.
- **Up to five wishes** per child are drawn next to the flask of coins, with their price in euros. The adult types them,
  or takes a ready-made one from [the base catalogue](catalogue.md#wishes).
- The balance never goes below zero **(proposal)**.

On the same page, the adult chooses up to five rewards to draw next to the goBilles of each child. Without a choice, the
app takes three: the cheapest, the dearest, and the one closest to the middle.

### The family pot

A pot apart, for all the children together: what the family sells second-hand goes into it. It is asked for by Axel on
2026-12-31, so that a child thinks "I do not need this any more, I can sell it".

- **A child proposes** something to sell, on any screen, without a code. An adult says how much it brought once it is sold,
  or that it is kept.
- **An adult can note a sale directly**, and what the family spent.
- **The swear flasks**: on the shared screen and on the page of the pot, a child says who swore. Once an adult confirms, like
  everything children say, 50 cents go into the pot. Each adult has a small flask there, with a coin for each time this
  month.
- **Someone close to the family**, an aunt or a friend, can have one too: a child types their first name, and the adult who
  confirms gives them their flask. They have no account. An adult can take the flask away: what was paid stays.
- The pot has its own flask, with coins that stack up, and up to five common wishes drawn next to it. The shared screen
  shows what it holds and what is missing for the next wish.
- It belongs to nobody in particular: it is not split between the children, and it earns no interest. The list says who had
  the idea.

### Interest on savings

Two settings for each child's chest, which work together:

- **A monthly rate**, chosen by the adults, who pay the interest themselves. The default is 0 %.
- **A fixed part of each payment** of pocket money, which goes into the chest on its own. The default is nothing.

**The interest has a limit in euros per month**, set with the rate. A child only notices a generous rate, and a generous
rate runs away: at 2 % a month, a chest of 500 € costs the parents 10 € a month, and at 5 %, 100 € become 180 € in a year.
The app shows the adult what a rate may cost before they accept it.

**(proposal)**

- Interest is added once a month, on what stayed in the chest for the whole month. It goes into the chest, so it earns
  interest too.
- The app says that a real bank pays far less, and counts by the year. Otherwise the child learns a wrong order of
  magnitude.

### The forecast chart

One clear chart answers "when will I have enough?": the chest month by month, up to the price of what the child is
saving for, with the date it is reached. What the child put in and the interest have two colours, so that the interest
can be seen growing. Moving the monthly amount moves the date.

With loans (see [section 13](#13-first-version-and-later)), the same chart compares waiting and borrowing. For something
at 30 €, with 5 € a month and a rate of 2 % a month:

| | Has it | Pays | Interest |
|---|---|---|---|
| Saves | after 6 months | 30 € | earns 1.54 € |
| Borrows at 0 % | today | 30 €, over 6 months | nothing |
| Borrows at 2 % | today | 32.28 €, over 7 months | costs 2.28 € |

### The simulator

A page of the dashboard to play with savings and loans, and understand them by trying. The child picks a price, an amount
per month and a rate, and the chart moves at once.

**(proposal)**

- **Nothing is real there**: no money moves, no adult is notified, and the page looks different from the bank, so that
  nobody mistakes one for the other.
- It starts from the child's own figures (pocket money, chest, goal), then everything can be changed.
- **Saving and borrowing show side by side**, for the same purchase.
- **Rates can go high, on purpose.** 60 € borrowed at 10 % a month, paid back at 5 € a month, never ends: the interest is
  6 € a month. The app says so in plain words instead of drawing an endless chart.
- From a result they like, the child can go on for real: set the savings goal, or ask for the loan once loans exist.
- Loans can be simulated from the first version, before the app offers real ones.

## 8. Screens

### The dashboard

For each child, two flasks side by side:

- one fills with **goBilles**. Along its side, marks show the rewards at the height of their price, and a mark lights up
  when the child can afford it;
- one fills with **pirate coins**, the pocket money. Its marks are what the child wants to buy. The coins are stacked and
  seen from the edge, so that the flask can go up to 500 €: a PlayStation, a Switch, a Steam Deck.

Next to them: the goals of the week, what is waiting for an answer, the savings chest, and the timer when one is running.
The button for a swear word is at the top, next to the name of the family.

On the page of a child, each goal says how many times are left and what the week gives in the end, each bonus is written in
its circle, and the page says until when the week counts. A chest without a goal shows what it could buy already, and what
comes next.

Under the date, seven bubbles show how far the week is, since the goals start again on Monday. Wednesday, Saturday and
Sunday are special to a child: they have a starfish, a boat and the sun instead of a letter.

**(proposal)**

- **A flask is full at the biggest thing drawn next to it**, or at what the child has when that is more. A child counts
  the pieces, so one marble is one goBille and one coin is one euro, and their size follows: few coins are large ones in
  one stack, many are small ones in three. Only beyond 112 goBilles or 100 € is a piece worth 2, 5 or 10, and under 12 €,
  a coin is worth cents. The value is written next to the flask.
- **It holds on one screen** on a tablet, lying or standing, for two children with eight goals each.
- **A tablet stays on by day**, from 7 to 21, while it shows the shared screen: a linked one, or one where an adult is signed
  in. At night, it may sleep.
- The number is always written next to the flask, and each mark has a picture: a child who cannot read yet understands it.

### The others

| Screen | For | What it does |
|---|---|---|
| Home | Adult | What is waiting, and ticking a chore in two taps |
| Child's page | Everyone | The dashboard of one child, with "I did it" and "I would like…" |
| Child mode | Child, on a parent's phone | The child's page, without settings or confirmation. Leaving it asks for a code that the adult chooses when lending the phone |
| Bank | Adult | Pocket money, other lines, savings and their rate, history. The child on screen stays written at the top |
| Simulator | Everyone | Playing with savings and loans, from what is in the child's own chest, or with made-up amounts and rates |
| Catalogue | Adult | Chores, goals, rewards and prices: pick, change, add |
| Prices | Adult | All the prices of one kind on one screen, to compare them, change one, or add an idea at the right price |
| How it works | Anyone, signed in or not (`/infos`) | The whole idea in six pictures, for a child who reads alone. What parents want to know is folded at the end |
| Settings | Adult | Children, adults, devices, currency, notifications |

## 9. Look

The sea. GoBilles are glass marbles with the head of a small fish, euros are pirate coins, and chests hold the savings and the
bank. Everything a child touches is large, and each action shows something: a marble falls in the water, a chest opens.

**(proposal)** Animations stay short, and stop when the device asks for less motion. Texts stay readable on the water,
in daylight and in the evening.

## 10. Notifications

- **Adults** are told of what waits for them: a chore to confirm, a reward asked for, something to sell, a swear word. Not
  the one on whose phone it happened.
- **One notification for each family, that fills up**, rather than one message per chore, which would kill the app. It rings
  for the first thing, then in silence for the next ones, until an adult looks. A reward rings each time, since the
  child is waiting. This replaces the evening message planned at first: nothing has to run on a schedule, and nothing
  about the family has to be kept elsewhere.
- **Each adult turns them on for each of their devices**, in the settings or from the offer on their page, which a "no"
  takes away for good.
- Touching it opens the page where one answers. Opening that page takes it away.
- **Once refused, the app may not ask again**: only the settings of the browser or of the phone can change it. A page
  (`/notifications`, open to anyone) says how, starting with the device it is read on. Its buttons make the browser ask,
  say when it did not, and send a real notification to this device only.
- The end of a timer is not told yet: nobody writes anything at that moment.
- On an iPhone, notifications work only once the app is on the home screen.

## 11. Children's data

- Kept: the nickname of the family, first name, avatar, chores, goBilles, pocket money. Nothing else: no last name, no date of birth, no photo, no
  address.
- Only the adults of the family and its linked devices can read them. This is enforced by the database rules, not only
  by the screens. The shared catalogues hold none of it.
- An adult can delete a child or the whole family, and everything goes with it **(proposal)**.
- **Before the app is online**, since anyone can create an account: a privacy page, a way to delete a family and an
  account, and a check of what the law asks for when an app holds data about minors.

## 12. Technical direction

A web app that can be installed on a phone, a tablet or a computer (PWA), in TypeScript with Vue, and Firebase for the
accounts and the data: see [the stack](research/03-stack/stack.md). The aim is to stay within the free plans. To settle
along the way:

- **Linked devices.** They have no Google account, but the database rules must recognise them. Firebase's anonymous
  sign-in gives a device a technical identity, which an adult adds to the family. The rules then let it read the family,
  report a chore and ask for a reward, but never confirm or accept.
- **Child mode on a parent's phone** hides the settings, but the phone stays signed in as the parent. It stops a curious
  child, not a determined teenager.
- **Pocket money on the right day.** Firebase's free plan runs nothing on a schedule. The app can add the missing
  payments when someone opens it, each with its real date, and never twice.
- **Notifications** need something that answers outside Firebase, whose free plan runs no code: a small Cloudflare Worker,
  which has no access to the database of its own.
- **History first.** Balances come from a list of lines, never edited. Loans can then be added without changing the rest.

**The repository is public**: the database rules can be read by anyone, so they must be tested. No key, password or
e-mail address in the code. Checks run on GitHub's own machines, never on a personal one.

## 13. First version, and later

**The first version is written** (2026-12-31): families, chores, goals, goBilles, the catalogue, rewards with their limits
and timers, pocket money, savings with their rate and its limit, the shared screen, the page of each child, the simulator,
linked devices, a phone lent to a child, and erasing everything. What was a **(proposal)** above was built that way, unless
it is in this list:

- An adult cannot give a date when they accept a reward.
- The currency has a name of its own, but always looks like marbles.
- Loans exist in the simulator only.

**Later**

- **Notifications** for the end of a timer, or for a child.
- **Ideas from other families**: see [section 6](#6-the-catalogue).
- **Loans, in euros**: asked for by the child, accepted by an adult, paid back from each payment by a share fixed at the
  start, so that the child always receives something. One at a time, up to about three months of pocket money. The adult
  chooses a rate of 0 % or a small cost, to learn what borrowing means. Before accepting, the child sees the total to pay
  back in euros and the chart: what is left month by month, and what the loan costs.
- **Unlocking a console** on its own when an adult accepts the reward, starting with Nintendo. To check first: whether
  Nintendo offers a supported way to do it.
- **Rewards that need no answer**, once a console can be unlocked.

## 14. Open questions

- Should **seeing friends** be for sale at all? One option: ordinary visits stay free, and only the extra ride or the
  sleepover has a price.
- Which **families** try it first, with children of what ages?
- Who reads the names typed by families before they are shared?
- Which **rates** should the app suggest, for savings and for loans?
- Is the **name** free?
