export interface ServiceGalleryImage {
  src: string;
  alt: string;
}

export interface ServiceItem {
  slug: string;
  title: string;
  shortTitle: string;
  image: string;
  fallbackImage: string;
  imageAlt: string;
  summary: string;
  overview: string;
  deliverables: string[];
  idealFor: string[];
  gallery: ServiceGalleryImage[];
}

export const SERVICES_CATALOG: ServiceItem[] = [
  {
    slug: 'event-management',
    title: 'Event Management',
    shortTitle: 'Event Management',
    image: '/assets/services/event-management.webp',
    fallbackImage: '/assets/services/event-management.jpg',
    imageAlt: 'Grand ballroom conference stage managed by White Horse Productions',
    summary:
      'End-to-end event planning, scheduling, venue coordination, and on-site show management for corporate, institutional, and public programs.',
    overview:
      'From initial creative briefing to final show-day wrap-up, our Bengaluru team manages every operational layer under single-point accountability. We follow a structured five-stage workflow—Discover, Design, Organize, Execute, and Review—keeping venues, vendors, budgets, and run-of-show timelines aligned.',
    deliverables: [
      'Concept planning, event budgeting, and master run-of-show scheduling',
      'Venue scouting, layout planning, and statutory permission coordination',
      'Vendor onboarding, technical crew management, and backstage control desks',
      'On-site stage management, show calling, and post-event wrap-up review',
    ],
    idealFor: [
      'Corporate Summits & Annual Gatherings',
      'Government & Institutional Programs',
      'Industry Conclaves & Conventions',
      'Large-Scale Public & Brand Events',
    ],
    gallery: [
      {
        src: '/assets/brochure/credai_conclave.jpg',
        alt: 'CREDAI Conclave plenary hall and panel stage executed by White Horse Productions',
      },
      {
        src: '/assets/brochure/karnataka_tourism_summit.jpg',
        alt: 'Delegation seating and official summit coordination in Bengaluru',
      },
    ],
  },
  {
    slug: 'artist-management',
    title: 'Artist Management',
    shortTitle: 'Artist Management',
    image: '/assets/services/artist-management.webp',
    fallbackImage: '/assets/services/artist-management.jpg',
    imageAlt: 'Live musicians performing on stage coordinated by White Horse Productions',
    summary:
      'Curation, booking, technical rider management, and on-ground hospitality for celebrities, live bands, DJs, speakers, and cultural ensembles.',
    overview:
      'The right talent shapes the energy of any stage. White Horse Productions handles artist shortlisting, contract negotiation, technical rider coordination, travel and greenroom logistics, and show-day cueing across contemporary entertainers, keynote speakers, and traditional cultural troupes.',
    deliverables: [
      'Talent curation for celebrities, live bands, stand-up comedians, and DJs',
      'Classical and traditional regional performance troupe programming',
      'Technical rider coordination, soundcheck scheduling, and backstage greenrooms',
      'Artist travel, accommodation, security escort, and hospitality management',
    ],
    idealFor: [
      'Gala Evenings & Annual Nights',
      'Live Concerts & Cultural Festivals',
      'Celebrity-Anchored Product Launches',
      'Keynote Speaker & Host Programs',
    ],
    gallery: [
      {
        src: '/assets/brochure/vivo_v25_unveil.jpg',
        alt: 'Celebrity guest appearance and media interaction at product unveil',
      },
      {
        src: '/assets/brochure/live_confetti_concert.jpg',
        alt: 'Live band finale with audience energy and full stage production',
      },
    ],
  },
  {
    slug: 'brand-identity-development',
    title: 'Brand Identity Development',
    shortTitle: 'Brand Identity',
    image: '/assets/services/brand-identity-development.webp',
    fallbackImage: '/assets/services/brand-identity-development.jpg',
    imageAlt: 'Architectural branded leadership series stage backdrop by White Horse Productions',
    summary:
      'Cohesive event identities, visual themes, campaign lockups, and spatial branding systems built to carry a unified story across every touchpoint.',
    overview:
      'Every flagship summit, launch, or anniversary deserves a recognizable visual signature. We translate brand guidelines and program themes into cohesive event identities that scale consistently across stages, digital screens, signage, print collateral, and delegate materials.',
    deliverables: [
      'Event naming, theme articulation, and visual identity guidelines',
      'Stage graphics, title cards, keynote templates, and motion lockups',
      'Wayfinding systems, directional signage, and branded venue zoning',
      'Consistent application across invitations, lanyards, dossiers, and gifting',
    ],
    idealFor: [
      'Flagship Leadership Series & Forums',
      'Company Milestones & Anniversaries',
      'Multi-City Corporate Roadshows',
      'Product & Brand Reveal Campaigns',
    ],
    gallery: [
      {
        src: '/assets/brochure/oppo_gratitude_meet.jpg',
        alt: 'Golden branded stage identity and digital podium for partner gratitude meet',
      },
      {
        src: '/assets/brochure/oppo_luminous_launch.jpg',
        alt: 'Custom campaign stage environment aligned with product launch identity',
      },
    ],
  },
  {
    slug: 'design-and-branding',
    title: 'Design & Branding',
    shortTitle: 'Design & Branding',
    image: '/assets/services/design-and-branding.webp',
    fallbackImage: '/assets/services/design-and-branding.jpg',
    imageAlt: 'Custom architectural exhibition stall and spatial branding installation',
    summary:
      'Spatial event design, custom exhibition pavilions, LED entrance arches, step-and-repeat walls, and print-to-physical venue branding.',
    overview:
      'Our design and fabrication teams turn empty ballrooms and exhibition halls into cohesive branded environments. We manage 2D/3D spatial layouts, custom carpentry, fabric printing, entrance arches, display plinths, and sponsor visibility walls from blueprint through installation.',
    deliverables: [
      '3D stage and spatial layouts with venue sightline verification',
      'Custom exhibition stalls, modular pavilions, and brand display plinths',
      'Entrance arches, photo walls, checkered media backdrops, and podium wraps',
      'On-site print branding, rigging supervision, and finish quality checks',
    ],
    idealFor: [
      'Trade Shows & Exhibition Pavilions',
      'Corporate Conferences & Summits',
      'Retail & Product Launch Installations',
      'Media & Press Backdrop Environments',
    ],
    gallery: [
      {
        src: '/assets/brochure/akamai_summit.jpg',
        alt: 'Corner wrap-around branded stage design for leadership summit',
      },
      {
        src: '/assets/brochure/oppo_luminous_launch.jpg',
        alt: 'Layered geometric frame installation surrounding product launch LED screen',
      },
    ],
  },
  {
    slug: 'digital-marketing',
    title: 'Digital Marketing',
    shortTitle: 'Digital Marketing',
    image: '/assets/services/digital-marketing.webp',
    fallbackImage: '/assets/services/digital-marketing.jpg',
    imageAlt: 'Brand launch stage crafted for digital campaign amplification and social media coverage',
    summary:
      'Pre-event buzz, social media campaign assets, live event digital amplification, and post-event highlight distribution for maximum audience reach.',
    overview:
      'A well-produced event continues working long after the lights dim. We align event storytelling with digital touchpoints—designing teaser visuals, social-ready launch moments, media backdrops, and rapid post-event reels so audiences engage before, during, and after show day.',
    deliverables: [
      'Pre-event launch teasers, digital invitations, and countdown creative suites',
      'Social-ready stage framing, photo booths, and branded backdrop zones',
      'On-site story capture coordination for real-time social media publishing',
      'Post-event digital recap assets for web, LinkedIn, Instagram, and YouTube',
    ],
    idealFor: [
      'Product Launches & Brand Reveals',
      'Flagship Public & Industry Summits',
      'Cultural Shows & Concert Promotions',
      'Corporate Campaign Activations',
    ],
    gallery: [
      {
        src: '/assets/brochure/oppo_luminous_launch.jpg',
        alt: 'Visual campaign stage designed for photography and digital coverage',
      },
      {
        src: '/assets/brochure/vivo_v25_unveil.jpg',
        alt: 'Red-carpet media backdrop supporting press and social amplification',
      },
    ],
  },
  {
    slug: 'hospitality-and-catering',
    title: 'Hospitality & Catering',
    shortTitle: 'Hospitality & Catering',
    image: '/assets/services/hospitality-and-catering.webp',
    fallbackImage: '/assets/services/hospitality-and-catering.jpg',
    imageAlt: 'Curated champagne wall hospitality service at a White Horse Productions event',
    summary:
      'Thoughtful guest hospitality, VIP reception desks, banquet styling, curated beverage walls, and seamless catering coordination.',
    overview:
      'From the moment delegates arrive to the final gala toast, warm and well-paced hospitality defines guest experience. We coordinate traditional welcomes, dedicated VIP lounges, themed banquet setups, beverage installations, and catering service flows matched to your audience.',
    deliverables: [
      'Welcome desks, guest check-in hosts, and VIP reception coordination',
      'Curated champagne walls, cocktail stations, and formal banquet styling',
      'Multi-cuisine catering vendor coordination and dietary schedule management',
      'Custom delegate hampers, room drops, and corporate gifting fulfillment',
    ],
    idealFor: [
      'Gala Banquets & Award Evenings',
      'VIP Corporate & Ministerial Receptions',
      'Destination Weddings & Celebrations',
      'Multi-Day Summits & Conferences',
    ],
    gallery: [
      {
        src: '/assets/brochure/gifting/executive_hamper.jpg',
        alt: 'Custom executive hospitality hamper and delegate welcome kit',
      },
      {
        src: '/assets/brochure/gifting/festive_copper_box.jpg',
        alt: 'Curated festive copperware hospitality gift box',
      },
    ],
  },
  {
    slug: 'ip-curation',
    title: 'IP Curation',
    shortTitle: 'IP Curation',
    image: '/assets/services/ip-curation.webp',
    fallbackImage: '/assets/services/ip-curation.jpg',
    imageAlt: 'Illuminated signature stage environment curated for a live event IP',
    summary:
      'Original event property development, signature show formats, programming architecture, and recurring annual franchise execution.',
    overview:
      'We partner with brands, associations, and institutions to turn bold ideas into signature recurring properties. From initial format design and audience journey mapping to stage language, annual programming calendars, and multi-edition production consistency, we help build enduring event IPs.',
    deliverables: [
      'Original event concept development, format structure, and edition blueprints',
      'Signature stage architecture and recurring visual identity systems',
      'Annual programming schedules combining content, awards, and live entertainment',
      'Turnkey multi-city and multi-year production continuity',
    ],
    idealFor: [
      'Annual Industry Leadership Forums',
      'Signature Brand Festivals & Concerts',
      'Recurring Award & Recognition Shows',
      'Cultural & Tourism Showcase Properties',
    ],
    gallery: [
      {
        src: '/assets/brochure/concert_light_array.jpg',
        alt: 'Warm architectural lighting rig framing a live concert IP stage',
      },
      {
        src: '/assets/brochure/live_confetti_concert.jpg',
        alt: 'Packed outdoor festival audience during signature live finale',
      },
    ],
  },
  {
    slug: 'led-display-and-av-solutions',
    title: 'LED Display & AV Solutions',
    shortTitle: 'LED & AV Solutions',
    image: '/assets/services/led-display-and-av-solutions.webp',
    fallbackImage: '/assets/services/led-display-and-av-solutions.jpg',
    imageAlt: 'Seamless 90-degree wrap-around LED display wall engineered by White Horse Productions',
    summary:
      'Fine-pitch indoor LED walls, 90-degree corner wrap-around screens, IMAG displays, professional sound systems, and redundant playback switching.',
    overview:
      'High-brightness LED engineering and calibrated audio transform venues into crisp, commanding visual environments. We deploy corner-joined ballroom LED canvases, outdoor festival screens, flown line-array sound reinforcement, confidence monitors, and backup media servers tailored to each room.',
    deliverables: [
      'Seamless fine-pitch indoor and 90-degree wrap-around LED video walls',
      'Outdoor weather-rated festival screens, IMAG wings, and digital totems',
      'Line-array PA reinforcement, wireless mic racks, and press audio feeds',
      'Multi-input video switching, resolution mapping, and backup redundancy',
    ],
    idealFor: [
      'Keynote Summits & Executive Plenaries',
      'Dealer Meets & Product Reveals',
      'Gala Backdrop Storytelling',
      'Concerts & Outdoor Live Venues',
    ],
    gallery: [
      {
        src: '/assets/brochure/akamai_summit.jpg',
        alt: 'Fine-pitch wrap-around LED screen and illuminated stage edge at Akamai Summit',
      },
      {
        src: '/assets/brochure/oppo_gratitude_meet.jpg',
        alt: 'Wide ballroom LED backdrop paired with digital lectern display',
      },
    ],
  },
  {
    slug: 'logistics-and-accommodation',
    title: 'Logistics & Accommodation',
    shortTitle: 'Logistics & Stay',
    image: '/assets/services/logistics-and-accommodation.webp',
    fallbackImage: '/assets/services/logistics-and-accommodation.jpg',
    imageAlt: 'Dedicated fleet of luxury white coaches for event delegate transport',
    summary:
      'Hotel room-block contracting, airport transfers, chauffeur-driven VIP fleets, luxury coaches, freight warehousing, and route dispatch control.',
    overview:
      'Complex multi-day programs rely on precision behind the scenes. White Horse Productions coordinates venue and 5-star hotel room blocks, airport meet-and-greets, luxury coaches and executive vehicles, pre-event material warehousing, and real-time ground movement dispatch.',
    deliverables: [
      'Hotel room-block contracting, rooming lists, and check-in hospitality desks',
      'Luxury coaches, shuttle loops, chauffeur-driven cars, and VIP airport transfers',
      'Material movement, freight warehousing, load-in and strike crew scheduling',
      'On-ground transport coordinators and contingency route management',
    ],
    idealFor: [
      'Multi-Day Corporate Conferences',
      'Large Delegation & Summit Movements',
      'Destination Weddings & Guest Transfers',
      'Multi-City Production Tours',
    ],
    gallery: [
      {
        src: '/assets/brochure/karnataka_tourism_summit.jpg',
        alt: 'Visiting domestic and international delegates hosted across multi-venue schedules',
      },
      {
        src: '/assets/brochure/credai_conclave.jpg',
        alt: 'Full-scale ballroom operations backed by coordinated freight and crew dispatch',
      },
    ],
  },
  {
    slug: 'production-and-technical-execution',
    title: 'Production & Technical Execution',
    shortTitle: 'Technical Production',
    image: '/assets/services/production-and-technical-execution.webp',
    fallbackImage: '/assets/services/production-and-technical-execution.jpg',
    imageAlt: 'Outdoor aluminum concert truss rig, line-array audio stacks, and LED screens',
    summary:
      'Heavy-duty stage fabrication, aluminum trussing, intelligent lighting rigs, power distribution, structural rigging, and disciplined show calling.',
    overview:
      'We bridge creative spatial concepts and physical engineering. From custom ballroom carpentry to covered outdoor festival structures, our production crews manage rigging plots, overhead moving-head lighting arrays, acoustic checks, backstage masking, and technical rehearsals.',
    deliverables: [
      'Custom stage platforms, tiered risers, and concealed cable management',
      'Heavy outdoor aluminum trussing, roof structures, and safety barricading',
      'Intelligent beam, wash, and architectural stage lighting programming',
      'Technical direction, cue rehearsals, power backup, and site safety checks',
    ],
    idealFor: [
      'Outdoor Concerts & Festivals',
      'Architectural Keynote Stages',
      'Grand Award Shows & Galas',
      'Large-Scale Institutional Productions',
    ],
    gallery: [
      {
        src: '/assets/brochure/concert_light_array.jpg',
        alt: 'Intelligent overhead box-truss beam lighting programmed for live performance',
      },
      {
        src: '/assets/brochure/oppo_gratitude_meet.jpg',
        alt: 'Clean stage riser finishing, lectern build, and beam lighting alignment',
      },
    ],
  },
  {
    slug: 'pyrotechnics-and-special-effects',
    title: 'Pyrotechnics & Special Effects',
    shortTitle: 'Pyro & Special FX',
    image: '/assets/services/pyrotechnics-and-special-effects.webp',
    fallbackImage: '/assets/services/pyrotechnics-and-special-effects.jpg',
    imageAlt: 'CO2 cryo jets and golden confetti finale illuminating a live festival stage',
    summary:
      'Synchronized CO2 cryo jets, cold spark fountains, golden confetti cannons, atmospheric haze, and cue-triggered reveal effects.',
    overview:
      'High-impact moments deserve crisp timing and strict safety protocols. We integrate cold pyrotechnics, CO2 cryo plumes, confetti launches, and low-lying stage fog directly into the lighting and audio show-call so product reveals, award walk-ups, and concert finales land right on the beat.',
    deliverables: [
      'Cold spark fountains suitable for indoor ballrooms and grand entrances',
      'Synchronized CO2 cryo jets and high-volume golden confetti cannons',
      'Controlled atmospheric haze and low-fog staging for dramatic reveals',
      'Safety clearance checks, licensed operators, and cue-synced firing',
    ],
    idealFor: [
      'Concert & Festival Grand Finales',
      'Flagship Product Reveals',
      'Award Winner Walk-Up Moments',
      'Wedding Sangeet & Reception Entries',
    ],
    gallery: [
      {
        src: '/assets/brochure/festival_pyro_finale.jpg',
        alt: 'High-plume CO2 jets and streamers during live band finale',
      },
      {
        src: '/assets/brochure/live_confetti_concert.jpg',
        alt: 'Golden confetti shower synchronized with stage lights and audience applause',
      },
    ],
  },
  {
    slug: 'video-production-and-content-creation',
    title: 'Video Production & Content Creation',
    shortTitle: 'Video Production',
    image: '/assets/services/video-production-and-content-creation.webp',
    fallbackImage: '/assets/services/video-production-and-content-creation.jpg',
    imageAlt: 'Multi-camera video crew filming a grand illuminated stage event',
    summary:
      'Multi-camera live event coverage, show films, highlight reels, stage motion graphics, and 360-degree capture experiences.',
    overview:
      'From crisp widescreen LED graphics running onstage to multi-camera live capture and fast-turnaround highlight edits, our content teams document every key moment cleanly for keynote playback, institutional archives, and social distribution.',
    deliverables: [
      'Multi-camera event documentation, live IMAG camera feeds, and sound capture',
      'Aftermovies, corporate highlight reels, and executive soundbite edits',
      'On-screen keynote openers, award sting animations, and stage motion visuals',
      'Interactive 360-degree camera booths and red-carpet media video capture',
    ],
    idealFor: [
      'Corporate Summits & Keynotes',
      'Concerts, Galas & Award Nights',
      'Product Launches & Brand Unveilings',
      'Wedding Films & Celebration Recaps',
    ],
    gallery: [
      {
        src: '/assets/brochure/live_confetti_concert.jpg',
        alt: 'On-stage camera operators documenting a packed live concert',
      },
      {
        src: '/assets/brochure/vivo_v25_unveil.jpg',
        alt: 'Red-carpet interview capture and media wall filming',
      },
    ],
  },
  {
    slug: 'wedding-planning-and-execution',
    title: 'Wedding Planning & Execution',
    shortTitle: 'Wedding Planning',
    image: '/assets/services/wedding-planning-and-execution.webp',
    fallbackImage: '/assets/services/wedding-planning-and-execution.jpg',
    imageAlt: 'Candlelit outdoor banquet dining tables prepared for a luxury wedding reception',
    summary:
      'Thoughtfully planned weddings and milestone celebrations covering venue sourcing, décor styling, sangeet production, hospitality, and guest logistics.',
    overview:
      'Whether hosting an intimate heritage courtyard ceremony or a grand multi-day celebration, we coordinate venue contracting, floral and lighting aesthetics, sangeet stage production, entertainment booking, guest hospitality, and airport transfers so families stay fully present in every moment.',
    deliverables: [
      'Venue scouting across heritage resorts, luxury hotels, and outdoor estates',
      'Décor direction, mandap and reception staging, and warm ambient lighting',
      'Sangeet AV production, live bands, DJs, and cold-pyro couple entry cues',
      'Guest RSVP desks, hotel blocks, airport fleets, and bespoke welcome hampers',
    ],
    idealFor: [
      'Destination & Heritage Resort Weddings',
      'Sangeet, Cocktail & Reception Nights',
      'Traditional Multi-Day Ceremonies',
      'Milestone Family Celebrations',
    ],
    gallery: [
      {
        src: '/assets/brochure/concert_light_array.jpg',
        alt: 'Warm golden stage lighting design adapted for evening sangeet celebrations',
      },
      {
        src: '/assets/brochure/gifting/festive_copper_box.jpg',
        alt: 'Curated traditional gift boxes for wedding guests and family welcomes',
      },
    ],
  },
];

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  return SERVICES_CATALOG.find((s) => s.slug === slug);
}
