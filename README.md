# Kidébarrasse

A family dashboard for chores and pocket money. Children earn **goBilles**, a virtual currency (*billes* are marbles),
by helping at home, and spend them on console time, a ride to a friend's or a sleepover. Their pocket money, in euros,
is kept next to it, like in a small family bank. The name is "Qui débarrasse ?" ("who clears the table?").

- **Status**: specification only, no code yet.
- **Run locally**: nothing to run yet.
- **Deployed**: not deployed.

## How it works

1. A parent creates the family, adds the children by first name, and invites the other adults with a link.
2. **Daily chores** (setting the table) earn nothing one by one: reaching the goal of the week earns a bonus.
   **Extras** (washing the car) earn goBilles each time.
3. A child says "I did it" and an adult confirms. An adult can also tick the chore directly.
4. The child asks for a reward from the family's shop, and an adult accepts or refuses. Chores, rewards and prices come
   from a large base catalogue that each family changes as it likes.
5. Pocket money is added on its own every month or every week. The child can put some aside for something bigger.

GoBilles and euros never mix: neither can be changed into the other.

Children have no account, no e-mail address and no password, and do not need a device: a parent's phone is enough.
The whole family can also be shown on a shared screen: an old tablet, or the computer in the living room.

## Documents

- [docs/specification.md](docs/specification.md): what the app does, screen by screen, and what is still open.
- [docs/catalogue.md](docs/catalogue.md): the base catalogue of chores and rewards, with their prices.
- [docs/research/](docs/research/README.md): how the project was thought through, step by step.

The interface will be in French; code and docs are in English.

## This repository is public

Never commit a key, a password, an e-mail address, or anything about a real family. Examples use made-up names.
