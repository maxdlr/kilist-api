const en = {
  passwordReset: {
    subject: (code: string) => `Your Kilist reset code: ${code}`,
    preheader: (minutes: number) => `Your code is good for ${minutes} minutes.`,
    title: (name: string) => `Here is your code, ${name}`,
    note: (minutes: number) => `Valid for ${minutes} minutes, one use only`,
    body: "Enter this code in the app to choose a new password.",
    notYou: "Didn't ask for this? Ignore this email. Your password stays the same.",
    footer: (email: string) =>
      `Sent to ${email} because someone asked to reset the password on this Kilist account.`,
  },
  signupConfirm: {
    subject: (code: string) => `Welcome to Kilist. Your code: ${code}`,
    preheader: "One code and you are ready to start.",
    title: (name: string) => `Welcome, ${name}`,
    note: (minutes: number) => `Valid for ${minutes} minutes, one use only`,
    body: "Enter this code in the app to confirm your email and get started.",
    notYou: "Didn't sign up? Ignore this email. Your address won't be confirmed.",
    footer: (email: string) =>
      `Sent to ${email} because this address was used to create a Kilist account.`,
  },
  memberJoined: {
    subject: (member: string) => `${member} joined your household on Kilist`,
    preheader: "You now share the same items and shopping list.",
    title: (member: string) => `${member} joined your household`,
    note: (household: string, players: number) =>
      `${household} · ${players} ${players === 1 ? "member" : "members"}`,
    body: "You now share the same items and shopping list.",
    button: "Open Kilist",
    notYou: (member: string, support: string) => `Don't know ${member}? Write to ${support}.`,
    footer: (email: string, household: string) =>
      `Sent to ${email} because you are a member of ${household} on Kilist.`,
  },
  accountDeleted: {
    subject: "Your Kilist account is deleted",
    preheader: "Your account, points and looks are gone.",
    title: "Your account is deleted",
    hero: "Goodbye",
    note: (name: string) => `Thanks for using Kilist, ${name}`,
    body: "Your account, points and unlocked looks are gone. This can't be undone.",
    lastInHousehold: "You were the last one in your household, so its items were deleted too.",
    notYou: (support: string) => `Didn't do this? Write to ${support} right away.`,
    footer: (email: string) =>
      `Sent to ${email} because this Kilist account was deleted. This is the last email you will get from us.`,
  },
  releaseUpdate: {
    preheader: "See what changed in the latest version.",
    title: "New in Kilist",
    button: "Update Kilist",
    footer: (email: string) => `Sent to ${email} because you have a Kilist account.`,
    unsubscribe: "Unsubscribe from updates",
  },
  memberLeft: {
    subject: (member: string) => `${member} left your household on Kilist`,
    preheader: "Your items and shopping list stay as they are.",
    title: (member: string) => `${member} left your household`,
    note: (household: string, players: number) =>
      `${household} · ${players} ${players === 1 ? "member" : "members"}`,
    body: "Your items and shopping list stay as they are. You can invite someone else from the app anytime.",
    button: "Open Kilist",
    footer: (email: string, household: string) =>
      `Sent to ${email} because you are a member of ${household} on Kilist.`,
  },
  purchaseConfirm: {
    subject: (skin: string) => `Your Kilist purchase: ${skin}`,
    preheader: "Thank you. Your new look is ready.",
    title: (name: string) => `Thanks for your purchase, ${name}`,
    rows: {
      item: "Item",
      itemValue: (skin: string) => `${skin} look`,
      price: "Price",
      date: "Date",
      order: "Order",
    },
    body: "Your new look is ready in the app.",
    button: (skin: string) => `Use ${skin}`,
    store: (store: string) =>
      `${store} handles the payment and refunds, and sends its own receipt.`,
    footer: (email: string) =>
      `Sent to ${email} because this purchase was made on this Kilist account.`,
  },
  skinUnlock: {
    versus: {
      subject: "You unlocked Versus. Time to race.",
      preheader: "Same items. Fastest wins.",
      stub: "PRIZE WON",
      title: "You unlocked",
      hero: "VERSUS",
      note: (tickets: number, balance: number) => `${tickets} tickets redeemed · ${balance} left`,
      tagline: "Same items. Fastest wins.",
      body: "Race your household through the daily items, then chase the record at the store.",
      button: "Wear Versus",
    },
    roast: {
      subject: "YOU UNLOCKED ROAST. SORRY.",
      preheader: (tickets: number) => `YOU PAID ${tickets} TICKETS TO BE INSULTED. RESPECT.`,
      stub: "PRIZE WON",
      title: "YOU ACTUALLY UNLOCKED",
      hero: "ROAST",
      note: (tickets: number, balance: number) => `${tickets} TICKETS GONE. ${balance} LEFT.`,
      tagline: "THE APP HATES YOUR LISTS. NOW IT HAS YOUR ATTENTION.",
      body: "",
      button: "PUT IT ON",
    },
    footer: (email: string) =>
      `Sent to ${email} because this skin was unlocked on this Kilist account.`,
  },
  specialListInvite: {
    subject: (actor: string, specialList: string) => `${actor} invited you to ${specialList}`,
    preheader: "See who brings what, and split the costs.",
    title: (specialList: string) => specialList,
    note: (dates: string, people: number) => `${dates} · ${people} ${people === 1 ? "person" : "people"}`,
    body: (actor: string) => `${actor} put you on the list. Have a look before you join.`,
    button: "Open the special list",
    footer: (email: string) => `Sent to ${email} because someone added this address to a special list on Kilist.`,
  },
  specialListInstall: {
    subject: (actor: string, specialList: string) => `${actor} invited you to ${specialList}`,
    preheader: "See who brings what, and split the costs, in Kilist.",
    title: (specialList: string) => specialList,
    note: (dates: string, people: number) => `${dates} · ${people} ${people === 1 ? "person" : "people"}`,
    body: (actor: string) => `${actor} is putting this together, and you're on the list. See who brings what and split the costs, in Kilist.`,
    button: "Get Kilist and join",
    browser: "Just look at the list in my browser",
    closing: "Your invitation waits for you in the app: sign up with this email and it's on your home.",
    footer: (email: string) => `Sent to ${email} because someone added this address to a special list on Kilist.`,
  },
  specialListEnded: {
    subject: (specialList: string) => `${specialList} ended: here is who owes whom`,
    preheader: "Record what you paid in the app.",
    title: (specialList: string) => `${specialList} ended`,
    note: (total: string, share: string) => `${total} spent · ${share} each`,
    empty: "Nobody owes anything.",
    body: "Kilist doesn't move money: pay the way you like, then tap “I paid” in the app.",
    button: "Settle up",
    footer: (email: string) => `Sent to ${email} because you are in this special list on Kilist.`,
  },
};

export type EmailContent = typeof en;

export default en;
