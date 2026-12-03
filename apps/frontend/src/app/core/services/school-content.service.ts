import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PublicGalleryAlbum } from '../models/gallery.models';
import {
  LucideBell,
  LucideBlocks,
  LucideBookOpen,
  LucideCompass,
  LucideDroplets,
  LucideFootprints,
  LucideGraduationCap,
  LucideHeartHandshake,
  LucideLaptop,
  LucideLeaf,
  LucideLightbulb,
  LucideMapPin,
  LucidePaintbrush,
  LucidePuzzle,
  LucideShapes,
  LucideSparkles,
  LucideTarget,
  LucideTrophy,
  LucideUsersRound,
  LucideUtensils,
  LucideVolleyball,
} from '@lucide/angular';
import { BehaviorSubject, map, of } from 'rxjs';
import { LanguageService } from './language.service';
import type {
  AcademicLevel,
  ActivityItem,
  FacilityItem,
  GalleryPhoto,
  NavLinkItem,
  PillarItem,
  QuickLinkItem,
  SchoolInfo,
  SchoolUpdate,
  UpdateKind,
  UpdateSectionMeta,
} from '../models/school.models';

@Injectable({ providedIn: 'root' })
export class SchoolContentService {
  private readonly http = inject(HttpClient);
  private readonly language = inject(LanguageService);
  readonly dynamicHeroSlides = signal<{ src: string; alt: string }[]>([]);
  readonly featuredAlbum = signal<PublicGalleryAlbum | null>(null);
  readonly homeGalleryCategories = signal<
    {
      id: number;
      name: string;
      slug: string;
      photos: {
        id: number;
        url: string;
        alt: string;
        caption?: string | null;
        album_slug?: string | null;
        album_title?: string | null;
        category_slug: string;
        category_name: string;
      }[];
    }[]
  >([]);
  readonly homeGalleryPhotos = signal<
    {
      id: number;
      url: string;
      alt: string;
      caption?: string | null;
      album_slug?: string | null;
      album_title?: string | null;
      category_slug: string;
      category_name: string;
    }[]
  >([]);

  private homepageRequested = false;

  loadHomepage(): void {
    if (this.homepageRequested) return;
    this.homepageRequested = true;

    this.http
      .get<{
        heroSlides?: { src: string; alt: string }[];
        featuredAlbum?: PublicGalleryAlbum | null;
        homeGalleryCategories?: ReturnType<SchoolContentService['homeGalleryCategories']>;
        homeGalleryPhotos?: ReturnType<SchoolContentService['homeGalleryPhotos']>;
      }>('/api/public/homepage')
      .subscribe({
        next: (res) => {
          if (Array.isArray(res.heroSlides)) {
            this.dynamicHeroSlides.set(res.heroSlides);
          }
          this.featuredAlbum.set(res.featuredAlbum ?? null);
          this.homeGalleryCategories.set(
            Array.isArray(res.homeGalleryCategories) ? res.homeGalleryCategories : [],
          );
          this.homeGalleryPhotos.set(
            Array.isArray(res.homeGalleryPhotos) ? res.homeGalleryPhotos : [],
          );
        },
      });
  }

  readonly navigation: NavLinkItem[] = [
    { to: '/', title: 'Home' },
    {
      to: '/about',
      title: 'About Us',
      children: [
        {
          to: '/about',
          title: 'About Our School',
          description:
            'Learn about our story, vision, mission, and student-centered educational philosophy.',
          icon: LucideHeartHandshake,
        },
        {
          to: '/teachers',
          title: 'Our Team',
          description: 'Meet the dedicated educators and staff guiding our students every day.',
          icon: LucideUsersRound,
        },
      ],
    },
    {
      to: '/academics',
      title: 'Academics',
      children: [
        {
          to: '/academics',
          title: 'Academic Overview',
          description:
            'A complete overview of our academic philosophy, learning environment, and educational approach.',
          icon: LucideCompass,
        },
        {
          to: '/academics/levels',
          title: 'Academic Levels',
          description:
            'Explore the different stages of education offered at Pragyan Paathshala.',
          icon: LucideGraduationCap,
        },
        {
          to: '/academics/curriculum',
          title: 'Curriculum',
          description:
            'Discover our learning areas, academic structure, and educational curriculum.',
          icon: LucideBookOpen,
        },
        {
          to: '/academics/teaching-learning',
          title: 'Teaching & Learning',
          description:
            'Learn about our teaching philosophy and how we encourage meaningful learning.',
          icon: LucideLightbulb,
        },
        {
          to: '/academics/student-activities',
          title: 'Student Activities',
          description:
            'Explore learning experiences, student participation, academic activities, and educational opportunities.',
          icon: LucideSparkles,
        },
      ],
    },
    {
      to: '/activities',
      title: 'Student Life',
      children: [
        {
          to: '/activities',
          title: 'Student Life Overview',
          description:
            'Explore sports, arts, clubs, outdoor learning and daily student experiences.',
          icon: LucideVolleyball,
        },
        {
          to: '/achievements',
          title: 'Achievements',
          description:
            'Celebrating student milestones in academics, sports, creativity and competitions.',
          icon: LucideTrophy,
        },
      ],
    },
    { to: '/gallery', title: 'Gallery' },
    { to: '/events', title: 'Notices & Events' },
    { to: '/contact', title: 'Contact' },
  ];

  readonly localizedNavigation = computed<NavLinkItem[]>(() => {
    if (!this.language.isNepali()) {
      return this.navigation;
    }
    return [
      { to: '/', title: 'गृहपृष्ठ' },
      {
        to: '/about',
        title: 'हाम्रो बारेमा',
        children: [
          {
            to: '/about',
            title: 'विद्यालय परिचय',
            description: 'हाम्रो कथा, दृष्टिकोण, लक्ष्य र बाल-केन्द्रित शिक्षण दर्शनबारे जान्नुहोस्।',
            icon: LucideHeartHandshake,
          },
          {
            to: '/teachers',
            title: 'हाम्रो टोली',
            description: 'विद्यार्थीहरूलाई हरेक दिन मार्गदर्शन गर्ने समर्पित शिक्षक तथा कर्मचारीहरू।',
            icon: LucideUsersRound,
          },
        ],
      },
      {
        to: '/academics',
        title: 'शैक्षिक कार्यक्रम',
        children: [
          {
            to: '/academics',
            title: 'शैक्षिक सारांश',
            description: 'हाम्रो शैक्षिक दर्शन, सिकाइ वातावरण र शिक्षण विधिको समग्र परिचय।',
            icon: LucideCompass,
          },
          {
            to: '/academics/levels',
            title: 'शैक्षिक तहहरू',
            description: 'प्रज्ञा पाठशालामा प्रदान गरिने विभिन्न कक्षा र तहहरूको जानकारी।',
            icon: LucideGraduationCap,
          },
          {
            to: '/academics/curriculum',
            title: 'पाठ्यक्रम',
            description: 'हाम्रा सिकाइ क्षेत्र, शैक्षिक संरचना र पाठ्यक्रमको विवरण।',
            icon: LucideBookOpen,
          },
          {
            to: '/academics/teaching-learning',
            title: 'शिक्षण र सिकाइ',
            description: 'अर्थपूर्ण सिकाइलाई प्रोत्साहन गर्ने हाम्रो शिक्षण पद्धति।',
            icon: LucideLightbulb,
          },
          {
            to: '/academics/student-activities',
            title: 'विद्यार्थी गतिविधि',
            description: 'सिकाइ अनुभव, विद्यार्थी सहभागिता र शैक्षिक अवसरहरू।',
            icon: LucideSparkles,
          },
        ],
      },
      {
        to: '/activities',
        title: 'विद्यार्थी जीवन',
        children: [
          {
            to: '/activities',
            title: 'विद्यार्थी जीवन सारांश',
            description: 'खेलकुद, कला, क्लब, बाह्य सिकाइ र दैनिक विद्यार्थी अनुभवहरू।',
            icon: LucideVolleyball,
          },
          {
            to: '/achievements',
            title: 'उपलब्धिहरू',
            description: 'शैक्षिक, खेलकुद, सिर्जनात्मकता र प्रतियोगितामा विद्यार्थी सफलताहरू।',
            icon: LucideTrophy,
          },
        ],
      },
      { to: '/gallery', title: 'ग्यालेरी' },
      { to: '/events', title: 'सूचना र कार्यक्रम' },
      { to: '/contact', title: 'सम्पर्क' },
    ];
  });

  readonly school = computed<SchoolInfo>(() =>
    this.language.pick(
      {
        name: 'Pragyan Paathshala',
        nepali: 'प्रज्ञा पाठशाला',
        location: 'Latikoili, Birendranagar-9, Surkhet',
        address: 'Latikoili, Birendranagar-9, Surkhet, Karnali Province, Nepal',
        established: '2073 BS',
        phone: '984-1920320',
        email: 'pathashalap@gmail.com',
        whatsapp: '+977 984-1920320',
        officeHours: null,
        social: [],
        mission:
          'Make learning enjoyable and useful, and help children become confident, creative and responsible individuals.',
        welcome:
          'Pragyan Paathshala is committed to providing a supportive and child-friendly educational environment where children can explore their interests, develop their abilities and enjoy meaningful learning experiences. We believe every child is unique and deserves opportunities to grow academically, creatively, socially and physically.',
        vision:
          'To become a model quality school with social responsibility that identifies and nurtures the inherent talents of children, enabling them to become capable, responsible and good citizens of society and the nation.',
        philosophy:
          'Every child is unique. We believe children should learn according to their abilities, interests, pace and individual needs in an environment that encourages exploration, creativity, collaboration and personal growth.',
      },
      {
        name: 'प्रज्ञा पाठशाला',
        nepali: 'प्रज्ञा पाठशाला',
        location: 'लाटीकोइली, वीरेन्द्रनगर-९, सुर्खेत',
        address: 'लाटीकोइली, वीरेन्द्रनगर-९, सुर्खेत, कर्णाली प्रदेश, नेपाल',
        established: '२०७३ वि.सं.',
        phone: '984-1920320',
        email: 'pathashalap@gmail.com',
        whatsapp: '+977 984-1920320',
        officeHours: null,
        social: [],
        mission:
          'सिकाइलाई रमाइलो र उपयोगी बनाउँदै बालबालिकालाई आत्मविश्वासी, सिर्जनशील र जिम्मेवार नागरिक बन्न मद्दत गर्नु।',
        welcome:
          'प्रज्ञा पाठशाला बालबालिकाले आफ्ना रुचि खोज्न, क्षमता विकास गर्न र अर्थपूर्ण सिकाइ अनुभव लिन सक्ने सहयोगी तथा बाल-मैत्री शैक्षिक वातावरण प्रदान गर्न प्रतिबद्ध छ। प्रत्येक बालबालिका अद्वितीय हुन्छन् र उनीहरूले शैक्षिक, सिर्जनशील, सामाजिक र शारीरिक रूपमा अघि बढ्ने अवसर पाउनुपर्छ भन्ने हाम्रो विश्वास छ।',
        vision:
          'बालबालिकाको अन्तर्निहित प्रतिभा पहिचान गरी पोषण गर्ने सामाजिक उत्तरदायित्वसहितको नमुना गुणस्तरीय विद्यालय बन्नु, जसले समाज र राष्ट्रका सक्षम, जिम्मेवार र असल नागरिक तयार पार्छ।',
        philosophy:
          'प्रत्येक बालबालिका अद्वितीय हुन्छन्। खोज, सिर्जनशीलता, सहकार्य र व्यक्तिगत विकासलाई प्रोत्साहन गर्ने वातावरणमा बालबालिकाले आफ्नो क्षमता, रुचि, गति र आवश्यकताअनुसार सिक्नुपर्छ भन्ने हाम्रो विश्वास छ।',
      },
    ),
  );

  readonly mapsUrl = computed(() => {
    const info = this.school();
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${info.name}, ${info.address}`)}`;
  });

  readonly levels = computed<AcademicLevel[]>(() =>
    this.language.pick(
      [
        {
          id: 'early-learning',
          title: 'Early Childhood Development',
          grades: 'Nursery & early learning',
          description:
            'Play and hands-on exploration give young children space to ask questions, try new things and build confidence at their own pace.',
          image: '/assets/images/early-learning.webp',
          alt: 'Children exploring wooden learning materials with an adult',
        },
        {
          id: 'grades-1-8',
          title: 'School Years',
          grades: 'Grades 1–8',
          description:
            'As children grow, practical work and collaboration help them think creatively, take more responsibility and connect what they learn to daily life.',
          image: '/assets/images/classroom.webp',
          alt: 'Three children working together at a classroom desk',
        },
      ],
      [
        {
          id: 'early-learning',
          title: 'पूर्व-बाल्यकाल विकास',
          grades: 'नर्सरी र प्रारम्भिक सिकाइ',
          description:
            'खेल र प्रयोगात्मक अन्वेषणले साना बालबालिकालाई प्रश्न सोध्न, नयाँ कुरा प्रयास गर्न र आफ्नै गतिमा आत्मविश्वास निर्माण गर्न सघाउँछ।',
          image: '/assets/images/early-learning.webp',
          alt: 'शिक्षकको मार्गदर्शनमा सिकाइ सामग्री प्रयोग गरिरहेका बालबालिका',
        },
        {
          id: 'grades-1-8',
          title: 'विद्यालय तह',
          grades: 'कक्षा १–८',
          description:
            'बालबालिका हुर्कंदै जाँदा प्रयोगात्मक कार्य र सहकार्यले उनीहरूलाई सिर्जनशील सोच्न, जिम्मेवारी लिन र सिकाइलाई दैनिक जीवनसँग जोड्न मद्दत गर्छ।',
          image: '/assets/images/classroom.webp',
          alt: 'कक्षाकोठामा सँगै अध्ययन गरिरहेका विद्यार्थीहरू',
        },
      ],
    ),
  );

  readonly gradeOptions = computed<string[]>(() =>
    this.language.pick(
      ['Nursery', 'Other early learning level (to confirm)', ...Array.from({ length: 8 }, (_, i) => `Grade ${i + 1}`)],
      ['नर्सरी', 'अन्य प्रारम्भिक तह', ...Array.from({ length: 8 }, (_, i) => `कक्षा ${i + 1}`)],
    ),
  );

  readonly quickLinks = computed<QuickLinkItem[]>(() =>
    this.language.pick(
      [
        { title: 'Nursery to Grade 8', detail: 'Explore academics', to: '/academics', icon: LucideGraduationCap },
        { title: 'Notice Board', detail: 'Information for families', to: '/notices', icon: LucideBell },
        { title: 'Admissions', detail: 'Start your inquiry', to: '/admissions', icon: LucideBookOpen },
        { title: 'Visit the school', detail: 'Find us in Surkhet', to: '/contact', icon: LucideMapPin },
      ],
      [
        { title: 'नर्सरीदेखि कक्षा ८', detail: 'शैक्षिक कार्यक्रम हेर्नुहोस्', to: '/academics', icon: LucideGraduationCap },
        { title: 'सूचना पाटी', detail: 'अभिभावकका लागि जानकारी', to: '/notices', icon: LucideBell },
        { title: 'भर्ना', detail: 'भर्ना सोधपुछ सुरु गर्नुहोस्', to: '/admissions', icon: LucideBookOpen },
        { title: 'विद्यालय भ्रमण', detail: 'सुर्खेतमा हामीलाई भेट्नुहोस्', to: '/contact', icon: LucideMapPin },
      ],
    ),
  );

  readonly pillars = computed<PillarItem[]>(() =>
    this.language.pick(
      [
        {
          title: 'Child-Centered Learning',
          icon: LucideHeartHandshake,
          description:
            'Room to learn at an individual pace, guided by each child’s abilities, interests and needs.',
        },
        {
          title: 'Creative Learning Experiences',
          icon: LucidePaintbrush,
          description:
            'Practical, open-ended learning that invites children to imagine, make and ask why.',
        },
        {
          title: 'Montessori-Inspired Approaches',
          icon: LucideBlocks,
          description: 'Hands-on exploration that encourages independence in the early years.',
        },
        {
          title: 'Individual Talent Development',
          icon: LucideTarget,
          description: 'Attention to each child’s strengths and opportunities to develop them.',
        },
        {
          title: 'Collaborative Learning',
          icon: LucideUsersRound,
          description:
            'Learning with others builds empathy, cooperation and the confidence to share ideas.',
        },
        {
          title: 'Holistic Development',
          icon: LucideLeaf,
          description:
            'Academic, creative, social and physical growth are all part of a child’s education.',
        },
        {
          title: 'Technology-Assisted Learning',
          icon: LucideLaptop,
          description: 'A focus on using technology purposefully to support curiosity and understanding.',
        },
        {
          title: 'Extracurricular Activities',
          icon: LucideVolleyball,
          description: 'A belief in the value of movement and experiences beyond classroom lessons.',
        },
      ],
      [
        {
          title: 'बाल-केन्द्रित सिकाइ',
          icon: LucideHeartHandshake,
          description: 'प्रत्येक बालबालिकाको क्षमता, रुचि र आवश्यकताअनुसार आफ्नै गतिमा सिक्ने अवसर।',
        },
        {
          title: 'सिर्जनशील सिकाइ अनुभव',
          icon: LucidePaintbrush,
          description: 'कल्पना गर्न, निर्माण गर्न र प्रश्न सोध्न प्रेरित गर्ने प्रयोगात्मक सिकाइ।',
        },
        {
          title: 'मोन्टेसरी-प्रेरित पद्धति',
          icon: LucideBlocks,
          description: 'प्रारम्भिक वर्षहरूमा आत्मनिर्भरता बढाउने प्रयोगात्मक अन्वेषण।',
        },
        {
          title: 'व्यक्तिगत प्रतिभा विकास',
          icon: LucideTarget,
          description: 'प्रत्येक बालबालिकाको सबल पक्षमा ध्यान र त्यसलाई निखार्ने अवसर।',
        },
        {
          title: 'सहकार्यपूर्ण सिकाइ',
          icon: LucideUsersRound,
          description: 'अरूसँग मिलेर सिक्दा सहानुभूति, सहकार्य र विचार साट्ने आत्मविश्वास बढ्छ।',
        },
        {
          title: 'समग्र विकास',
          icon: LucideLeaf,
          description: 'शैक्षिक, सिर्जनशील, सामाजिक र शारीरिक विकास शिक्षाका अभिन्न अंग हुन्।',
        },
        {
          title: 'प्रविधि-सहायक सिकाइ',
          icon: LucideLaptop,
          description: 'जिज्ञासा र बुझाइ बढाउन प्रविधिको उद्देश्यपूर्ण प्रयोग।',
        },
        {
          title: 'अतिरिक्त क्रियाकलाप',
          icon: LucideVolleyball,
          description: 'कक्षाकोठा बाहिरका खेलकुद तथा अनुभवहरूको महत्त्वपूर्ण भूमिका।',
        },
      ],
    ),
  );

  readonly facilities = computed<FacilityItem[]>(() =>
    this.language.pick(
      [
        { title: 'Child-friendly spaces', icon: LucideHeartHandshake },
        { title: 'Flexible classroom arrangements', icon: LucideShapes },
        { title: 'Clean drinking water', icon: LucideDroplets },
        { title: 'Child-accessible toilets', icon: LucideFootprints },
        { title: 'Nutrition-oriented snacks', icon: LucideUtensils },
        { title: 'Learning materials & technology', icon: LucideLaptop },
        { title: 'Physical & extracurricular activities', icon: LucideVolleyball },
      ],
      [
        { title: 'बाल-मैत्री स्थानहरू', icon: LucideHeartHandshake },
        { title: 'लचिलो कक्षाकोठा व्यवस्थापन', icon: LucideShapes },
        { title: 'सफा खानेपानी', icon: LucideDroplets },
        { title: 'बाल-अनुकूल शौचालय', icon: LucideFootprints },
        { title: 'पोषणयुक्त खाजा', icon: LucideUtensils },
        { title: 'सिकाइ सामग्री र प्रविधि', icon: LucideLaptop },
        { title: 'शारीरिक तथा अतिरिक्त क्रियाकलाप', icon: LucideVolleyball },
      ],
    ),
  );

  readonly activities = computed<ActivityItem[]>(() =>
    this.language.pick(
      [
        { title: 'Sports', icon: LucideVolleyball, image: '/assets/images/sports.webp', description: 'Movement, fair play and teamwork.' },
        { title: 'Art and Creativity', icon: LucidePaintbrush, image: '/assets/images/art.webp', description: 'Making, experimenting and expressing ideas.' },
        { title: 'Outdoor Learning', icon: LucideLeaf, image: '/assets/images/outdoor.webp', description: 'Curiosity and care for the world around us.' },
        { title: 'Educational Activities', icon: LucideBookOpen, image: '/assets/images/early-learning.webp', description: 'Hands-on experiences that connect ideas to everyday life.' },
        { title: 'Cultural Activities', icon: LucideSparkles, description: 'Exploring stories, traditions and community.' },
        { title: 'Science and Technology', icon: LucideLightbulb, description: 'Asking questions and testing ideas.' },
        { title: 'Celebrations', icon: LucideHeartHandshake, description: 'Making space for shared moments and belonging.' },
        { title: 'Student Participation', icon: LucidePuzzle, description: 'Building confidence by taking part and contributing.' },
      ],
      [
        { title: 'खेलकुद', icon: LucideVolleyball, image: '/assets/images/sports.webp', description: 'स्वस्थ शरीर, अनुशासन र सामूहिक भावना।' },
        { title: 'कला र सिर्जनशीलता', icon: LucidePaintbrush, image: '/assets/images/art.webp', description: 'चित्रकला, प्रयोग र विचारको अभिव्यक्ति।' },
        { title: 'बाह्य सिकाइ', icon: LucideLeaf, image: '/assets/images/outdoor.webp', description: 'प्रकृतिप्रतिको जिज्ञासा र हेरचाह।' },
        { title: 'शैक्षिक गतिविधि', icon: LucideBookOpen, image: '/assets/images/early-learning.webp', description: 'विचारलाई दैनिक जीवनसँग जोड्ने प्रयोगात्मक अनुभव।' },
        { title: 'सांस्कृतिक गतिविधि', icon: LucideSparkles, description: 'कथा, परम्परा र समुदायको अन्वेषण।' },
        { title: 'विज्ञान र प्रविधि', icon: LucideLightbulb, description: 'प्रश्न सोध्ने र विचार परीक्षण गर्ने अभ्यास।' },
        { title: 'उत्सव र समारोह', icon: LucideHeartHandshake, description: 'सामूहिक खुशी र आत्मीयताका क्षणहरू।' },
        { title: 'विद्यार्थी सहभागिता', icon: LucidePuzzle, description: 'सक्रिय सहभागिताबाट आत्मविश्वास निर्माण।' },
      ],
    ),
  );

  readonly photos = signal<GalleryPhoto[]>([
    {
      src: '/assets/images/classroom.webp',
      title: 'Learning together',
      category: 'Classroom',
      alt: 'Three children sharing an activity at a wooden classroom desk',
    },
    {
      src: '/assets/images/art.webp',
      title: 'Making with color',
      category: 'Creative Arts',
      alt: 'A child painting with bright colors',
    },
    {
      src: '/assets/images/sports.webp',
      title: 'Learning through play',
      category: 'Sports',
      alt: 'Children running together with a ball outdoors',
    },
    {
      src: '/assets/images/early-learning.webp',
      title: 'Hands-on discovery',
      category: 'Classroom',
      alt: 'Young children exploring blocks at a low table with an adult',
    },
    {
      src: '/assets/images/outdoor.webp',
      title: 'Growing curiosity',
      category: 'Outdoors',
      alt: 'Two children examining a seedling together outside',
    },
  ]);

  readonly updateSections: Record<UpdateKind, UpdateSectionMeta> = {
    news: {
      label: 'School News',
      description: 'School stories, academic updates and community highlights.',
    },
    events: {
      label: 'Upcoming Events',
      description: 'Find dates and details for school events when they are confirmed.',
    },
    notices: {
      label: 'Notice Board',
      description: 'A place for families to find official notices, schedules and admission updates.',
    },
  };

  private readonly updatesSubject = new BehaviorSubject<SchoolUpdate[]>([
    {
      kind: 'news',
      slug: 'learning-stories',
      category: 'Learning',
      title: 'Learning through making and doing',
      image: '/assets/images/learning-together.webp',
      summary: 'An example space for sharing classroom stories and practical learning projects.',
      body: 'Use this space to publish a school-approved story about how students explored an idea, worked together and reflected on what they learned. This sample does not describe a specific school activity.',
      sample: true,
    },
    {
      kind: 'news',
      slug: 'student-highlights',
      category: 'Student life',
      title: 'Student work and achievements',
      image: '/assets/images/art.webp',
      summary: 'A space to share verified student projects and celebrate their progress.',
      body: 'No achievements or competition results have been published. This example shows how a future update could be presented.',
      sample: true,
    },
    {
      kind: 'notices',
      slug: 'school-notice',
      category: 'School schedule',
      title: 'Term schedules and holidays',
      image: '/assets/images/classroom.webp',
      summary: 'A space for school-approved notices and important reminders.',
      body: 'This example shows where families will be able to find school notices. No dates, schedule changes or instructions have been published here.',
      sample: true,
    },
    {
      kind: 'notices',
      slug: 'admission-updates',
      category: 'Admissions',
      title: 'Admission updates',
      image: '/assets/images/early-learning.webp',
      summary: 'A space for confirmed admission information and announcements.',
      body: 'Admissions information, including timelines and any requirements, must be confirmed by the school. This example is not an announcement that admissions are open.',
      sample: true,
    },
    {
      kind: 'notices',
      slug: 'examination-notices',
      category: 'Academics',
      title: 'Examination information',
      image: '/assets/images/classroom.webp',
      summary: 'A placeholder for examination schedules and guidance for families.',
      body: 'No examination dates or instructions have been published. This is a sample notice only.',
      sample: true,
    },
    {
      kind: 'events',
      slug: 'school-activities',
      category: 'Events',
      title: 'School activities and events',
      image: '/assets/images/art.webp',
      summary: 'A space for school-approved event details and activity updates.',
      body: 'This example shows the layout for a future school event or activity update. No upcoming event is being announced.',
      sample: true,
    },
  ]);

  readonly updates$ = this.updatesSubject.asObservable();
  readonly updates = toSignal(this.updates$, { initialValue: [] as SchoolUpdate[] });

  readonly newsUpdates = computed(() => this.updates().filter((u) => u.kind === 'news'));
  readonly eventUpdates = computed(() => this.updates().filter((u) => u.kind === 'events'));
  readonly noticeUpdates = computed(() => this.updates().filter((u) => u.kind === 'notices'));

  getUpdateByKindAndSlug$(kind: string, slug: string) {
    return this.updates$.pipe(
      map((items) =>
        items.find((post) => post.slug === slug && (post.kind === kind || kind === 'news')),
      ),
    );
  }

  updatePath(item: SchoolUpdate): string {
    return `/${item.kind}/${item.slug}`;
  }

  getPageTitle$(pathname: string) {
    return of(pathname).pipe(
      map((path) => {
        const items = this.updates();
        const article = items.find(
          (item) => path === this.updatePath(item) || path === `/news/${item.slug}`,
        );
        const navTitle =
          this.navigation.find((nav) => nav.to === path)?.title ??
          this.navigation
            .flatMap((nav) => nav.children ?? [])
            .find((sub) => sub.to === path)?.title;
        const extraTitles: Record<string, string> = {
          '/admissions': 'Admissions',
          '/achievements': 'Student Achievements',
          '/notices': 'Notice Board',
          '/events': 'Upcoming Events',
          '/news': 'News & Stories',
          '/facilities': 'Facilities',
          '/teachers': 'Teachers',
          '/staff': 'Teachers',
        };
        const prefixTitle = path.startsWith('/gallery/')
          ? 'Gallery Album'
          : path.startsWith('/teachers/')
            ? 'Teacher Profile'
            : undefined;
        const page = article?.title ?? navTitle ?? extraTitles[path] ?? prefixTitle ?? 'Page not found';
        return path === '/'
          ? `${this.school().name} · Surkhet, Nepal`
          : `${page} · ${this.school().name}`;
      }),
    );
  }
}
