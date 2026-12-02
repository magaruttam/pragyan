import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LanguageService } from '../../core/services/language.service';
import { EyebrowComponent } from '../../shared/components/eyebrow/eyebrow.component';
import { FiltersComponent } from '../../shared/components/filters/filters.component';
import { PageIntroComponent } from '../../shared/components/page-intro/page-intro.component';

interface StaffMember {
  name: string;
  role: string;
  department: string;
  grades: string;
  bio: string;
  image: string;
  alt: string;
}

@Component({
  selector: 'app-staff',
  standalone: true,
  imports: [PageIntroComponent, EyebrowComponent, FiltersComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './staff.component.html',
})
export class StaffComponent {
  protected readonly lang = inject(LanguageService);
  protected readonly department = signal('All');

  protected readonly staff = computed<StaffMember[]>(() => [
    {
      name: this.lang.pick('Sita Sharma', 'सीता शर्मा'),
      role: this.lang.pick('Principal & Academic Lead', 'प्रधानाध्यापक तथा शैक्षिक प्रमुख'),
      department: this.lang.pick('Leadership', 'नेतृत्व'),
      grades: this.lang.pick('Nursery – Grade 8', 'नर्सरी – कक्षा ८'),
      bio: this.lang.pick(
        'Guides curriculum planning, teacher mentoring, and a supportive, child-friendly school culture.',
        'पाठ्यक्रम योजना, शिक्षक मार्गदर्शन र सहयोगी तथा बालमैत्री विद्यालय संस्कृतिको नेतृत्व गर्नुहुन्छ।',
      ),
      image: '/assets/images/teacher-1.jpg',
      alt: this.lang.pick(
        'Portrait of a Nepali female school principal smiling in a sunlit classroom',
        'उज्यालो कक्षाकोठामा मुस्कुराइरहेकी नेपाली महिला प्रधानाध्यापकको तस्बिर',
      ),
    },
    {
      name: this.lang.pick('Ramesh Adhikari', 'रमेश अधिकारी'),
      role: this.lang.pick('Mathematics & Science Teacher', 'गणित तथा विज्ञान शिक्षक'),
      department: this.lang.pick('Primary & Middle', 'प्राथमिक तथा आधारभूत'),
      grades: this.lang.pick('Grades 4 – 8', 'कक्षा ४ – ८'),
      bio: this.lang.pick(
        'Encourages practical inquiry, problem-solving, and hands-on experiments in everyday learning.',
        'दैनिक सिकाइमा प्रयोगात्मक खोजी, समस्या समाधान र व्यावहारिक अभ्यासलाई प्रोत्साहन गर्नुहुन्छ।',
      ),
      image: '/assets/images/teacher-2.jpg',
      alt: this.lang.pick(
        'Portrait of a Nepali male teacher smiling in a bright classroom with bookshelves',
        'किताबका र्‍याक भएको उज्यालो कक्षाकोठामा मुस्कुराइरहेका नेपाली पुरुष शिक्षकको तस्बिर',
      ),
    },
    {
      name: this.lang.pick('Anita Gurung', 'अनिता गुरुङ'),
      role: this.lang.pick('Early Childhood Educator', 'प्रारम्भिक बालशिक्षा शिक्षिका'),
      department: this.lang.pick('Early Childhood', 'प्रारम्भिक बालविकास'),
      grades: this.lang.pick('Nursery – UKG', 'नर्सरी – यूकेजी'),
      bio: this.lang.pick(
        'Creates warm, play-based routines where young learners explore, ask questions, and build confidence.',
        'साना विद्यार्थीहरूले खेल्दै सिक्ने, प्रश्न सोध्ने र आत्मविश्वास बढाउने न्यानो वातावरण सिर्जना गर्नुहुन्छ।',
      ),
      image: '/assets/images/teacher-3.jpg',
      alt: this.lang.pick(
        'Portrait of a Nepali female early childhood teacher in a bright Montessori classroom',
        'उज्यालो मोन्टेसरी कक्षाकोठामा रहेकी नेपाली महिला प्रारम्भिक बालशिक्षा शिक्षिकाको तस्बिर',
      ),
    },
    {
      name: this.lang.pick('Bikash Thapa', 'विकास थापा'),
      role: this.lang.pick('Arts & Physical Education', 'कला तथा शारीरिक शिक्षा'),
      department: this.lang.pick('Arts & Sports', 'कला तथा खेलकुद'),
      grades: this.lang.pick('Grades 1 – 8', 'कक्षा १ – ८'),
      bio: this.lang.pick(
        'Leads creative arts, teamwork, and outdoor games that help children stay active and expressive.',
        'बालबालिकालाई सक्रिय र अभिव्यक्तिशील राख्न सिर्जनात्मक कला, सामूहिक कार्य र बाह्य खेलकुदको नेतृत्व गर्नुहुन्छ।',
      ),
      image: '/assets/images/teacher-4.jpg',
      alt: this.lang.pick(
        'Portrait of a Nepali male arts and sports teacher standing in a sunny school courtyard',
        'घमाइलो विद्यालय प्राङ्गणमा उभिएका नेपाली पुरुष कला तथा खेलकुद शिक्षकको तस्बिर',
      ),
    },
  ]);

  protected readonly departments = computed(() => [
    ...new Set(this.staff().map((member) => member.department)),
  ]);

  protected readonly visibleStaff = computed(() => {
    const active = this.department();
    return active === 'All'
      ? this.staff()
      : this.staff().filter((member) => member.department === active);
  });
}
