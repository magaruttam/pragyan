import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Type, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowDown,
  LucideArrowRight,
  LucideAward,
  LucideBookOpen,
  LucideCheckCircle2,
  LucideCompass,
  LucideEye,
  LucideGraduationCap,
  LucideHeartHandshake,
  LucideLightbulb,
  LucideMapPin,
  LucidePalette,
  LucideShieldCheck,
  LucideSparkles,
  LucideTarget,
  LucideUsers,
  LucideWrench,
} from '@lucide/angular';
import { LanguageService } from '../../core/services/language.service';
import { EyebrowComponent } from '../../shared/components/eyebrow/eyebrow.component';

interface IconCardItem {
  title: string;
  description?: string;
  icon: Type<unknown>;
}

interface JourneyStep {
  step: string;
  stage: string;
  subtitle: string;
  icon: Type<unknown>;
  highlight?: boolean;
}

interface EnvironmentPhoto {
  src: string;
  alt: string;
  caption: string;
  spanClass: string;
}

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [
    RouterLink,
    NgComponentOutlet,
    EyebrowComponent,
    LucideArrowDown,
    LucideArrowRight,
    LucideEye,
    LucideMapPin,
    LucideTarget,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './about.component.html',
})
export class AboutComponent {
  protected readonly lang = inject(LanguageService);

  protected readonly journeySteps = computed<JourneyStep[]>(() => [
    {
      step: '01',
      stage: this.lang.pick('EARLY CHILDHOOD', 'प्रारम्भिक बाल्यकाल'),
      subtitle: this.lang.pick(
        'Foundational curiosity, play-based discovery, and joyful early habits.',
        'आधारभूत जिज्ञासा, खेल-आधारित सिकाइ र रमाइलो प्रारम्भिक बानीहरूको विकास।',
      ),
      icon: LucideSparkles,
    },
    {
      step: '02',
      stage: this.lang.pick('BASIC LEVEL', 'आधारभूत तह'),
      subtitle: this.lang.pick(
        'Building strong literacy, numeracy, creativity, and collaborative skills.',
        'बलियो साक्षरता, गणनात्मक सीप, सिर्जनशीलता र सहकार्य सीपको निर्माण।',
      ),
      icon: LucideBookOpen,
    },
    {
      step: '03',
      stage: this.lang.pick('SECONDARY LEVEL', 'माध्यमिक तह'),
      subtitle: this.lang.pick(
        'Deepening analytical thinking, practical inquiry, and personal responsibility.',
        'विश्लेषणात्मक सोच, व्यावहारिक खोज र व्यक्तिगत जिम्मेवारीको गहिराइ।',
      ),
      icon: LucideCompass,
    },
    {
      step: '04',
      stage: this.lang.pick('GRADE 10', 'कक्षा १०'),
      subtitle: this.lang.pick(
        'Preparing confident, capable graduates ready for their next chapter.',
        'आगामी शैक्षिक यात्राका लागि आत्मविश्वासी र सक्षम विद्यार्थी तयार पार्ने।',
      ),
      icon: LucideGraduationCap,
      highlight: true,
    },
  ]);

  protected readonly approachHighlights = computed<IconCardItem[]>(() => [
    { title: this.lang.pick('Interactive Learning', 'अन्तरक्रियात्मक सिकाइ'), icon: LucideUsers },
    { title: this.lang.pick('Creativity and Exploration', 'सिर्जनशीलता र खोज'), icon: LucidePalette },
    { title: this.lang.pick('Student-Centered Education', 'विद्यार्थी-केन्द्रित शिक्षा'), icon: LucideHeartHandshake },
    { title: this.lang.pick('Practical Learning', 'व्यावहारिक सिकाइ'), icon: LucideWrench },
    { title: this.lang.pick('Confidence Building', 'आत्मविश्वास निर्माण'), icon: LucideCheckCircle2 },
    { title: this.lang.pick('Lifelong Learning', 'आजीवन सिकाइ'), icon: LucideLightbulb },
  ]);

  protected readonly coreValues = computed<IconCardItem[]>(() => [
    {
      title: this.lang.pick('Curiosity & Creativity', 'जिज्ञासा र सिर्जनशीलता'),
      description: this.lang.pick(
        'Encouraging students to explore, question, imagine and discover new possibilities.',
        'विद्यार्थीहरूलाई खोज्न, प्रश्न सोध्न, कल्पना गर्न र नयाँ सम्भावनाहरू पत्ता लगाउन प्रोत्साहन गर्ने।',
      ),
      icon: LucideLightbulb,
    },
    {
      title: this.lang.pick('Respect & Empathy', 'सम्मान र सहानुभूति'),
      description: this.lang.pick(
        'Developing kindness, respect, cooperation and understanding toward others.',
        'अरूप्रति दया, सम्मान, सहकार्य र समझदारीको भावना विकास गर्ने।',
      ),
      icon: LucideHeartHandshake,
    },
    {
      title: this.lang.pick('Discipline & Responsibility', 'अनुशासन र जिम्मेवारी'),
      description: this.lang.pick(
        'Building good habits, self-discipline, honesty, independence and responsibility.',
        'असल बानी, आत्म-अनुशासन, इमानदारी, आत्मनिर्भरता र जिम्मेवारीको विकास गर्ने।',
      ),
      icon: LucideShieldCheck,
    },
    {
      title: this.lang.pick('Growth & Excellence', 'विकास र उत्कृष्टता'),
      description: this.lang.pick(
        'Helping every student develop their abilities and strive for continuous improvement.',
        'प्रत्येक विद्यार्थीलाई आफ्नो क्षमता विकास गर्न र निरन्तर सुधारका लागि प्रयासरत रहन मद्दत गर्ने।',
      ),
      icon: LucideAward,
    },
    {
      title: this.lang.pick('Collaboration', 'सहकार्य'),
      description: this.lang.pick(
        'Promoting teamwork, sharing ideas, mutual learning and a sense of belonging.',
        'सामूहिक कार्य, विचार आदानप्रदान, पारस्परिक सिकाइ र अपनत्वको भावना प्रवर्द्धन गर्ने।',
      ),
      icon: LucideUsers,
    },
    {
      title: this.lang.pick('Holistic Development', 'समग्र विकास'),
      description: this.lang.pick(
        'Supporting academic, physical, emotional, social and creative growth.',
        'शैक्षिक, शारीरिक, भावनात्मक, सामाजिक र सिर्जनात्मक विकासमा सहयोग गर्ने।',
      ),
      icon: LucideSparkles,
    },
  ]);

  protected readonly environmentPhotos = computed<EnvironmentPhoto[]>(() => [
    {
      src: '/assets/images/classroom.webp',
      alt: this.lang.pick(
        'Students learning together at a classroom desk',
        'कक्षाकोठाको डेस्कमा सँगै सिकिरहेका विद्यार्थीहरू',
      ),
      caption: this.lang.pick('Classroom Learning', 'कक्षाकोठा सिकाइ'),
      spanClass: 'md:col-span-2 md:row-span-2 min-h-[260px] md:min-h-[400px]',
    },
    {
      src: '/assets/images/art.webp',
      alt: this.lang.pick(
        'Student painting with bright colors during creative arts',
        'सिर्जनात्मक कला कक्षामा चम्किला रङहरूले चित्र बनाउँदै विद्यार्थी',
      ),
      caption: this.lang.pick('Creative Learning', 'सिर्जनात्मक सिकाइ'),
      spanClass: 'min-h-[200px]',
    },
    {
      src: '/assets/images/early-learning.webp',
      alt: this.lang.pick(
        'Teacher interacting with young students during hands-on activities',
        'व्यावहारिक गतिविधिमा साना विद्यार्थीहरूसँग शिक्षकको अन्तरक्रिया',
      ),
      caption: this.lang.pick('Guided Exploration', 'निर्देशित खोज'),
      spanClass: 'min-h-[200px]',
    },
    {
      src: '/assets/images/sports.webp',
      alt: this.lang.pick(
        'Students participating in outdoor sports activities',
        'बाहिरी खेलकुद गतिविधिमा सहभागी विद्यार्थीहरू',
      ),
      caption: this.lang.pick('Active Participation', 'सक्रिय सहभागिता'),
      spanClass: 'min-h-[200px]',
    },
    {
      src: '/assets/images/outdoor.webp',
      alt: this.lang.pick(
        'Students exploring nature together outdoors',
        'बाहिर प्रकृति सँगै अवलोकन गरिरहेका विद्यार्थीहरू',
      ),
      caption: this.lang.pick('Learning Together', 'सँगै सिक्ने वातावरण'),
      spanClass: 'min-h-[200px]',
    },
  ]);

  protected scrollToStory(): void {
    if (typeof document === 'undefined') return;
    document.getElementById('our-story')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
