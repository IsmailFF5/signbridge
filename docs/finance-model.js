// Murafiqi financial model (MAD). Pure function: assumptions in, monthly results out.
// Used by the investor page and checked from Node.
(function (root) {
  const DEFAULTS = {
    scenario: 'both',            // 'gov' | 'private' | 'both'
    months: 36,
    // --- team (monthly employer cost, MAD) ---
    devSalary: 16000,            // per developer
    designerSalary: 7000,        // part-time product / UX
    medicalAdvisor: 5000,        // part-time doctor
    lsmConsultant: 6000,         // Deaf association / sign-language consultant
    salesSalary: 15000,          // business development
    supportSalary: 9000,         // training & support
    raise: 0.05,                 // yearly salary increase
    // --- one-off launch costs (MVP phase, months 1-6) ---
    oneOff: {
      'Sign-language videos (≈200 phrases, Deaf signer + filming)': 30000,
      'Legal & data-protection compliance (CNDP, contracts)': 40000,
      'Security audit / penetration test': 50000,
      'Company set-up & accounting': 10000,
      'Pilot hardware: 10 tablet kits + 2 campaign boxes': 38000,
      'Field tests in rural areas (Skoura) & travel': 15000,
      'Brand & design': 10000
    },
    // --- recurring overhead ---
    hostingBase: 1500,           // Morocco-hosted server, backups, monitoring / month
    toolsMonthly: 600,           // domain, email, dev tools / month
    accounting: 1500,            // / month
    insurance: 1000,             // professional liability / month
    marketing: [3000, 8000, 12000], // / month in year 1, 2, 3
    // --- cost to serve one site ---
    hostingPerSite: 25,          // / site / month
    supportPerSite: 300,         // / site / month
    kitCost: 3200,               // one tablet + case + stand
    deployTravel: 1500,          // per new site
    // --- PRIVATE hospitals (B2B SaaS), e.g. hospital groups ---
    privSetup: 15000,            // per site, once (2 tablets, training, configuration)
    privTablets: 2,
    privMonthly: 3000,           // per site / month
    privSites: [3, 15, 40],      // active sites at the end of year 1, 2, 3
    privStart: 10,               // first paying month (pilot is free before)
    // --- GOVERNMENT (B2G): Ministry of Health, regional directorates, caravans ---
    govSetup: 12000,             // per health centre, once
    govTablets: 2,
    govAnnual: 12000,            // per health centre / year
    govSites: [0, 60, 210],      // centres under contract at the end of year 1, 2, 3
    govStart: 16,                // first contract month (public procurement is slow)
    govPaymentDelay: 4,          // months before public money is received
    // --- funding other than investors ---
    grants: 200000,              // e.g. innovation grants (amount to confirm)
    grantMonth: 9,
    // --- impact ---
    consultationsPerSite: 150    // Deaf / non-literate consultations per site per month
  };

  function teamCost(a, m) {        // m = 1..36
    const y = Math.ceil(m / 12), k = Math.pow(1 + a.raise, y - 1);
    let t = 2 * a.devSalary + a.designerSalary + a.medicalAdvisor + a.lsmConsultant;
    if (m >= 7) t += a.salesSalary;                         // business development from month 7
    if (y >= 2) t += a.devSalary + a.supportSalary;         // 3rd developer + support
    if (y >= 3) t += a.salesSalary + a.supportSalary;       // 2nd sales + 2nd support
    return t * k;
  }
  // Active sites at the end of month m: linear ramp between year-end targets, from the start month.
  function sitesAt(targets, start, m) {
    if (m < start) return 0;
    const ends = [12, 24, 36], pts = [[start - 1, 0]];
    targets.forEach((t, i) => { if (ends[i] >= start) pts.push([ends[i], Math.max(t, 0)]); });
    for (let i = 1; i < pts.length; i++) if (m <= pts[i][0]) {
      const [m0, s0] = pts[i - 1], [m1, s1] = pts[i];
      return Math.round(s0 + (s1 - s0) * (m - m0) / (m1 - m0));
    }
    return pts[pts.length - 1][1];
  }

  function run(input) {
    const a = Object.assign({}, DEFAULTS, input || {});
    const useGov = a.scenario !== 'private', usePriv = a.scenario !== 'gov';
    const oneOffTotal = Object.values(a.oneOff).reduce((s, v) => s + v, 0);
    const rows = [];
    let cash = 0, prevPriv = 0, prevGov = 0;
    const govInvoices = [];
    for (let m = 1; m <= a.months; m++) {
      const y = Math.ceil(m / 12);
      const priv = usePriv ? sitesAt(a.privSites, a.privStart, m) : 0;
      const gov = useGov ? sitesAt(a.govSites, a.govStart, m) : 0;
      const newPriv = Math.max(priv - prevPriv, 0), newGov = Math.max(gov - prevGov, 0);
      // revenue (recognised)
      const revPriv = newPriv * a.privSetup + priv * a.privMonthly;
      const revGov = newGov * a.govSetup + gov * a.govAnnual / 12;
      // cash in: private pays now, government pays after a delay
      govInvoices.push(revGov);
      const govCashIn = m > a.govPaymentDelay ? govInvoices[m - 1 - a.govPaymentDelay] : 0;
      const grant = m === a.grantMonth ? a.grants : 0;
      // costs
      const cogs = newPriv * (a.privTablets * a.kitCost + a.deployTravel) + newGov * (a.govTablets * a.kitCost + a.deployTravel)
        + (priv + gov) * (a.hostingPerSite + a.supportPerSite);
      const team = teamCost(a, m);
      const overhead = a.hostingBase + a.toolsMonthly + a.accounting + a.insurance + a.marketing[y - 1];
      const launch = m <= 6 ? oneOffTotal / 6 : 0;
      const revenue = revPriv + revGov;
      const costs = cogs + team + overhead + launch;
      cash += revPriv + govCashIn + grant - costs;
      rows.push({ m, y, priv, gov, revPriv, revGov, revenue, cogs, team, overhead, launch, costs, ebitda: revenue - costs, cash, grant });
      prevPriv = priv; prevGov = gov;
    }
    const years = [1, 2, 3].map(y => {
      const r = rows.filter(x => x.y === y), sum = k => r.reduce((s, x) => s + x[k], 0);
      return { year: y, revenue: sum('revenue'), revPriv: sum('revPriv'), revGov: sum('revGov'), cogs: sum('cogs'), team: sum('team'),
        overhead: sum('overhead'), launch: sum('launch'), costs: sum('costs'), ebitda: sum('ebitda'),
        sites: r[r.length - 1].priv + r[r.length - 1].gov, cashEnd: r[r.length - 1].cash };
    });
    const minCash = Math.min(0, ...rows.map(r => r.cash));
    const breakEven = (rows.find((r, i) => rows.slice(i).every(x => x.ebitda >= 0)) || {}).m || null;   // from here on, every month profitable
    const cashPositive = (rows.find((r, i) => rows.slice(i).every(x => x.cash >= 0) && i > 0) || {}).m || null;
    const mvp = { team6: [1, 2, 3, 4, 5, 6].reduce((s, m) => s + teamCost(a, m), 0), oneOff: oneOffTotal,
      overhead6: 6 * (a.hostingBase + a.toolsMonthly + a.accounting + a.insurance + a.marketing[0]) };
    mvp.total = mvp.team6 + mvp.oneOff + mvp.overhead6;
    const privUnit = { revenueYear: 12 * a.privMonthly, serveYear: 12 * (a.hostingPerSite + a.supportPerSite),
      setupMargin: a.privSetup - (a.privTablets * a.kitCost + a.deployTravel) };
    privUnit.grossMargin = 1 - privUnit.serveYear / privUnit.revenueYear;
    const govUnit = { revenueYear: a.govAnnual, serveYear: 12 * (a.hostingPerSite + a.supportPerSite), setupMargin: a.govSetup - (a.govTablets * a.kitCost + a.deployTravel) };
    govUnit.grossMargin = 1 - govUnit.serveYear / govUnit.revenueYear;
    // Fixed monthly costs at the end of year 3, and how many sites cover them
    const fixedY3 = teamCost(a, 36) + a.hostingBase + a.toolsMonthly + a.accounting + a.insurance + a.marketing[2];
    const contribPriv = a.privMonthly - a.hostingPerSite - a.supportPerSite, contribGov = a.govAnnual / 12 - a.hostingPerSite - a.supportPerSite;
    const breakEvenSites = { fixedY3, privOnly: Math.ceil(fixedY3 / contribPriv), govOnly: contribGov > 0 ? Math.ceil(fixedY3 / contribGov) : null, contribPriv, contribGov };
    return { a, rows, years, minCash, breakEvenSites, funding: Math.ceil(-minCash * 1.2 / 50000) * 50000, breakEven, cashPositive, mvp, privUnit, govUnit,
      costPerConsultPriv: a.privMonthly / a.consultationsPerSite, costPerConsultGov: a.govAnnual / 12 / a.consultationsPerSite };
  }
  root.MurafiqiModel = { DEFAULTS, run };
  if (typeof module !== 'undefined') module.exports = { DEFAULTS, run };
})(typeof window !== 'undefined' ? window : globalThis);
