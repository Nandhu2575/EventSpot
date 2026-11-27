// Sample events an admin can load once into an empty database, so a new deployment is not blank.
const day = 24 * 60 * 60 * 1000;

function at(daysFromNow, hour, minute = 0) {
  const d = new Date(Date.now() + daysFromNow * day);
  // Times are set in IST (UTC+5:30).
  d.setUTCHours(hour - 5, minute - 30, 0, 0);
  return d;
}

export function sampleEvents() {
  return [
    {
      title: 'React Kochi Meetup',
      description: 'Monthly meetup for React developers in Kochi. Two short talks on React 19 and server components, then open networking.',
      category: 'Tech', location: 'Kochi', venue: 'Infopark Phase 1, Kakkanad', startsAt: at(5, 17), price: 0, capacity: 80,
    },
    {
      title: 'Intro to Git and GitHub Workshop',
      description: 'Hands-on beginner workshop: commits, branches, pull requests and resolving merge conflicts. Bring a laptop.',
      category: 'Workshop', location: 'Thrissur', venue: 'Government Engineering College, Thrissur', startsAt: at(8, 10), price: 0, capacity: 60,
    },
    {
      title: 'Sunday Indie Music Evening',
      description: 'Three independent bands from Kerala playing original Malayalam and English songs on an open-air stage.',
      category: 'Music', location: 'Kochi', venue: 'Fort Kochi Beach Stage', startsAt: at(9, 18, 30), price: 299, capacity: 250,
    },
    {
      title: 'Beach Clean-up Drive',
      description: 'Community clean-up at Shanghumugham beach. Gloves and bags provided; volunteers get a certificate.',
      category: 'Community', location: 'Thiruvananthapuram', venue: 'Shanghumugham Beach', startsAt: at(6, 7), price: 0, capacity: 150,
    },
    {
      title: 'Watercolour Basics',
      description: 'A relaxed two-hour watercolour session for beginners. All materials are included in the ticket price.',
      category: 'Arts', location: 'Kozhikode', venue: 'Lalithakala Academy Art Gallery', startsAt: at(12, 15), price: 499, capacity: 25,
    },
    {
      title: '5K Fun Run',
      description: 'A timed 5 km run along the lake promenade, open to all ages. Water stations and a finisher medal.',
      category: 'Sports', location: 'Alappuzha', venue: 'Punnamada Lake Promenade', startsAt: at(15, 6), price: 199, capacity: 400,
    },
    {
      title: 'Kerala Street Food Walk',
      description: 'A guided evening walk through five local food stalls, with tasting portions at each stop.',
      category: 'Food', location: 'Kozhikode', venue: 'SM Street, Kozhikode', startsAt: at(10, 18), price: 350, capacity: 30,
    },
    {
      title: 'Web3 Builders Night',
      description: 'Lightning demos from student builders, followed by a Q&A on getting started with smart contracts.',
      category: 'Tech', location: 'Kochi', venue: 'Kerala Startup Mission, Kalamassery', startsAt: at(18, 17, 30), price: 0, capacity: 120,
    },
  ];
}
