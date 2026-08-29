# Examples policy

Every dataset in `examples/` is fully simulated. This is a hard rule, not a style
preference.

- No real people. Names, roles, companies, LinkedIn URLs, avatars, and citations are
  all invented. Never copy names or companies from Alex's actual network, Kinetic,
  or any real dataset on this machine.
- Placeholders only: `linkedin.com/in/<slug>-example`, `example.com` citations.
- If you adapt a real dataset's *shape* (counts, structure, edge density), that is
  fine. The values must be synthetic.
- Before publishing anything that embeds or ships an example, spot-check the data
  for real names and real URLs. If a real name appears, regenerate the dataset.
