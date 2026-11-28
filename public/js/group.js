// Demo group used by the prototype. In a real deployment this comes from the group's own register.
export function demoGroup() {
  const m = (id, name, hi, savings, loan, extra = []) => ({
    id, name, aliases: [name.toLowerCase(), hi, ...extra], savings_total: savings, loan_outstanding: loan,
  });
  return {
    id: "lakshmi-rampur",
    name: "Lakshmi Mahila Swayam Sahayata Samooh",
    name_hi: "लक्ष्मी महिला स्वयं सहायता समूह",
    village: "Rampur",
    meeting_no: 24,
    default_saving: 100,
    cash_in_box: 2350,
    members: [
      m("sunita", "Sunita", "सुनीता", 2300, 0, ["sunitha", "सुनिता"]),
      m("geeta", "Geeta", "गीता", 2300, 5000, ["gita", "गीता", "गिता"]),
      m("radha", "Radha", "राधा", 2300, 0),
      m("kamla", "Kamla", "कमला", 2200, 0, ["kamala", "कमल"]),
      m("meena", "Meena", "मीना", 2300, 0, ["mina", "मिना"]),
      m("pushpa", "Pushpa", "पुष्पा", 2300, 3000, ["पुष्प"]),
      m("savitri", "Savitri", "सावित्री", 2300, 0, ["savitry", "सावित्री"]),
      m("anita", "Anita", "अनीता", 2100, 2000, ["aneeta", "अनिता"]),
      m("rekha", "Rekha", "रेखा", 2300, 0),
      m("mamta", "Mamta", "ममता", 2300, 0, ["mamata"]),
    ],
  };
}
