# TODO

## Number parsing depends on the language

`CosmicCore.parseNumber` uses the Italian rule: a dot separates thousands, a comma is the
decimal mark ("1.500" is 1500, "2,5" is 2.5). Number fields show values in this format.

This is wrong for English, where "1.500" means 1.5 and "1,500" means 1500.

Before adding a non-Italian message pack:

- Take the decimal and group separators from the pack locale (for example with
  `Intl.NumberFormat(locale).formatToParts`), and make `parseNumber` use them.
- Keep the rule that a number shown in a field reads back to the same value.
