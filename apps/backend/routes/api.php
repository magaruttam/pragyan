<?php

use App\Http\Controllers\Admin\AboutController;
use App\Http\Controllers\Admin\AchievementController;
use App\Http\Controllers\Admin\AdmissionInquiryController;
use App\Http\Controllers\Admin\ContactMessageController;
use App\Http\Controllers\Admin\GalleryAlbumController;
use App\Http\Controllers\Admin\HeroSlideController;
use App\Http\Controllers\Admin\MediaFoundationController;
use App\Http\Controllers\Admin\NewsStoryController;
use App\Http\Controllers\Admin\NoticeController;
use App\Http\Controllers\Admin\PeriodController;
use App\Http\Controllers\Admin\PublicIdentityController;
use App\Http\Controllers\Admin\PublicPhotoSlotController;
use App\Http\Controllers\Admin\RoomController;
use App\Http\Controllers\Admin\SchoolClassController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\StudentController;
use App\Http\Controllers\Admin\SubjectAllocationController;
use App\Http\Controllers\Admin\SubjectController;
use App\Http\Controllers\Admin\TeacherController;
use App\Http\Controllers\Admin\TimetableController;
use App\Http\Controllers\Admin\TimetableEntryController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\WebsiteSettingsController;
use App\Http\Controllers\AssignmentController;
use App\Http\Controllers\AssignmentSubmissionController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\NewPasswordController;
use App\Http\Controllers\Auth\PasswordController;
use App\Http\Controllers\Auth\PasswordResetLinkController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PublicAchievementController;
use App\Http\Controllers\PublicAdmissionInquiryController;
use App\Http\Controllers\PublicAdmissionsController;
use App\Http\Controllers\PublicCalendarController;
use App\Http\Controllers\PublicContactController;
use App\Http\Controllers\PublicContactMessageController;
use App\Http\Controllers\PublicGalleryController;
use App\Http\Controllers\PublicHomepageController;
use App\Http\Controllers\PublicNewsController;
use App\Http\Controllers\PublicNoticeController;
use App\Http\Controllers\PublicPageController;
use App\Http\Controllers\PublicTeacherController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\TimetableViewController;
use Illuminate\Support\Facades\Route;

// -----------------------------------------------------------------------------
// Authentication (Sanctum Token API)
// -----------------------------------------------------------------------------
Route::post('/login', [AuthenticatedSessionController::class, 'store']);
Route::post('/forgot-password', [PasswordResetLinkController::class, 'store']);
Route::post('/reset-password', [NewPasswordController::class, 'store']);

// -----------------------------------------------------------------------------
// Public Read-Only JSON Endpoints
// -----------------------------------------------------------------------------
Route::get('/media/{id}', [MediaFoundationController::class, 'published'])
    ->whereNumber('id')
    ->name('media.published');
Route::get('/hero-slides/{heroSlide}/image', [HeroSlideController::class, 'image'])->whereNumber('heroSlide');
Route::get('/achievements', [PublicAchievementController::class, 'index']);

Route::prefix('public')->group(function (): void {
    Route::get('/homepage', [PublicHomepageController::class, 'index']);
    Route::get('/notices', [PublicNoticeController::class, 'index']);
    Route::get('/notices/archive', [PublicNoticeController::class, 'archive']);
    Route::get('/notices/{slug}', [PublicNoticeController::class, 'show'])->where('slug', '[a-z0-9]+(?:-[a-z0-9]+)*');
    Route::get('/team', [TeamController::class, 'index']);
    Route::get('/teachers', [PublicTeacherController::class, 'index']);
    Route::get('/teachers/{slug}', [PublicTeacherController::class, 'show'])->where('slug', '[a-z0-9]+(?:-[a-z0-9]+)*');
    Route::get('/about', [PublicPageController::class, 'about']);
    Route::get('/academics', [PublicPageController::class, 'academics']);
    Route::get('/admissions', [PublicAdmissionsController::class, 'index']);
    Route::post('/admission-inquiries', [PublicAdmissionInquiryController::class, 'store'])->middleware('throttle:10,1');
    Route::get('/news', [PublicNewsController::class, 'index']);
    Route::get('/news/archive', [PublicNewsController::class, 'archive']);
    Route::get('/news/{slug}', [PublicNewsController::class, 'show'])->where('slug', '[a-z0-9]+(?:-[a-z0-9]+)*');
    Route::get('/gallery', [PublicGalleryController::class, 'index']);
    Route::get('/gallery/archive', [PublicGalleryController::class, 'archive']);
    Route::get('/gallery/{slug}', [PublicGalleryController::class, 'show'])->where('slug', '[a-z0-9]+(?:-[a-z0-9]+)*');
    Route::get('/contact', [PublicContactController::class, 'index']);
    Route::post('/contact-messages', [PublicContactMessageController::class, 'store'])->middleware('throttle:10,1');
    Route::get('/calendar', [PublicCalendarController::class, 'index']);
});

// -----------------------------------------------------------------------------
// Authenticated Portal & Admin JSON API
// -----------------------------------------------------------------------------
Route::middleware(['auth:sanctum', 'active'])->group(function (): void {
    Route::get('/me', [AuthenticatedSessionController::class, 'me']);
    Route::post('/logout', [AuthenticatedSessionController::class, 'destroy']);

    // Dashboard (also aliased at /api/admin/dashboard for Angular frontend)
    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::get('/admin/dashboard', [DashboardController::class, 'index']);

    // Profile
    Route::get('/profile', [ProfileController::class, 'edit']);
    Route::patch('/profile', [ProfileController::class, 'update']);
    Route::put('/profile/password', [PasswordController::class, 'update']);
    Route::delete('/profile', [ProfileController::class, 'destroy']);

    // Timetable (read-only views; role rules enforced in the controller)
    Route::middleware('can:timetable.view')->group(function (): void {
        Route::get('/timetable', [TimetableViewController::class, 'show']);
        Route::get('/timetable/today', [TimetableViewController::class, 'today']);
        Route::get('/timetable/options', [TimetableViewController::class, 'options']);
    });

    // Assignments (role rules enforced in the controllers)
    Route::middleware('can:assignments.view')->group(function (): void {
        Route::get('/assignments', [AssignmentController::class, 'index']);
        Route::get('/assignments/{assignment}', [AssignmentController::class, 'show'])->whereNumber('assignment');
    });

    Route::middleware('can:assignments.manage')->group(function (): void {
        Route::get('/assignments/options', [AssignmentController::class, 'options']);
        Route::post('/assignments', [AssignmentController::class, 'store']);
        Route::put('/assignments/{assignment}', [AssignmentController::class, 'update'])->whereNumber('assignment');
        Route::delete('/assignments/{assignment}', [AssignmentController::class, 'destroy'])->whereNumber('assignment');
        Route::post('/assignments/{assignment}/publish', [AssignmentController::class, 'publish'])->whereNumber('assignment');
        Route::post('/assignments/{assignment}/close', [AssignmentController::class, 'close'])->whereNumber('assignment');
        Route::post('/assignments/{assignment}/reopen', [AssignmentController::class, 'reopen'])->whereNumber('assignment');
        Route::get('/assignments/{assignment}/submissions', [AssignmentSubmissionController::class, 'index'])->whereNumber('assignment');
        Route::put('/assignments/{assignment}/submissions/{submission}', [AssignmentSubmissionController::class, 'grade'])->whereNumber(['assignment', 'submission']);
    });

    Route::post('/assignments/{assignment}/submission', [AssignmentSubmissionController::class, 'submit'])
        ->whereNumber('assignment')
        ->middleware('can:assignments.submit');

    // Timetable administration (admin only)
    Route::prefix('admin')->middleware('can:timetable.manage')->group(function (): void {
        Route::apiResource('periods', PeriodController::class)->except(['show']);
        Route::apiResource('rooms', RoomController::class)->except(['show']);
        Route::apiResource('subject-allocations', SubjectAllocationController::class)->except(['show']);
        Route::apiResource('timetables', TimetableController::class)->except(['show']);
        Route::post('/timetables/{timetable}/publish', [TimetableController::class, 'publish']);
        Route::post('/timetables/{timetable}/archive', [TimetableController::class, 'archive']);
        Route::post('/timetables/{timetable}/restore', [TimetableController::class, 'restore']);
        Route::get('/timetables/{timetable}/available', [TimetableController::class, 'available']);
        Route::get('/timetables/{timetable}/load', [TimetableController::class, 'load']);
        Route::apiResource('timetable-entries', TimetableEntryController::class)->only(['store', 'update', 'destroy']);
    });

    // Staff-only modules
    Route::middleware('staff')->group(function (): void {
        // Media Library
        Route::get('/admin/media', [MediaFoundationController::class, 'status'])->middleware('can:media.view');
        Route::get('/admin/media/{id}/original', [MediaFoundationController::class, 'original'])->whereNumber('id')->middleware('can:media.view');
        Route::get('/admin/media/library', [MediaFoundationController::class, 'index']);
        Route::post('/admin/media/library', [MediaFoundationController::class, 'upload']);
        Route::patch('/admin/media/library/{asset}/metadata', [MediaFoundationController::class, 'updateMetadata'])->whereNumber('asset');
        Route::patch('/admin/media/library/{asset}/submit', [MediaFoundationController::class, 'submit'])->whereNumber('asset');
        Route::patch('/admin/media/library/{asset}/approve', [MediaFoundationController::class, 'approve'])->whereNumber('asset');
        Route::patch('/admin/media/library/{asset}/publish', [MediaFoundationController::class, 'publish'])->whereNumber('asset');
        Route::patch('/admin/media/library/{asset}/draft', [MediaFoundationController::class, 'draft'])->whereNumber('asset');
        Route::patch('/admin/media/library/{asset}/archive', [MediaFoundationController::class, 'archive'])->whereNumber('asset');
        Route::patch('/admin/media/library/{asset}/restore', [MediaFoundationController::class, 'restore'])->whereNumber('asset');
        Route::patch('/admin/media/library/{asset}/consent', [MediaFoundationController::class, 'consent'])->whereNumber('asset');

        // Students
        Route::patch('/admin/students/{student}/status', [StudentController::class, 'updateStatus']);
        Route::post('/admin/students/{student}/measurements', [StudentController::class, 'saveMeasurement']);
        Route::apiResource('/admin/students', StudentController::class);

        // Classes & Sections
        Route::get('/admin/classes', [SchoolClassController::class, 'index']);
        Route::post('/admin/classes', [SchoolClassController::class, 'store']);
        Route::put('/admin/classes/{schoolClass}', [SchoolClassController::class, 'update']);
        Route::delete('/admin/classes/{id}', [SchoolClassController::class, 'destroy']);
        Route::post('/admin/sections', [SchoolClassController::class, 'storeSection']);
        Route::put('/admin/sections/{section}', [SchoolClassController::class, 'updateSection']);
        Route::delete('/admin/sections/{section}', [SchoolClassController::class, 'destroySection']);

        // Admissions
        Route::middleware('can:admissions.manage')->group(function (): void {
            Route::get('/admin/admission-inquiries', [AdmissionInquiryController::class, 'index']);
            Route::get('/admin/admission-inquiries/{admissionInquiry}', [AdmissionInquiryController::class, 'show']);
            Route::patch('/admin/admission-inquiries/{admissionInquiry}/status', [AdmissionInquiryController::class, 'updateStatus']);
            Route::delete('/admin/admission-inquiries/{admissionInquiry}', [AdmissionInquiryController::class, 'destroy']);
        });

        // Contact Messages
        Route::get('/admin/contact-messages', [ContactMessageController::class, 'index']);
        Route::get('/admin/contact-messages/{contactMessage}', [ContactMessageController::class, 'show']);
        Route::patch('/admin/contact-messages/{contactMessage}/status', [ContactMessageController::class, 'updateStatus']);
        Route::delete('/admin/contact-messages/{contactMessage}', [ContactMessageController::class, 'destroy']);

        // Public News
        Route::prefix('admin/news')->group(function (): void {
            Route::get('/', [NewsStoryController::class, 'index']);
            Route::post('/', [NewsStoryController::class, 'store']);
            Route::put('/{newsStory}', [NewsStoryController::class, 'update']);
            Route::patch('/{newsStory}/transition', [NewsStoryController::class, 'transition']);
            Route::patch('/{newsStory}/feature', [NewsStoryController::class, 'feature']);
            Route::delete('/feature', [NewsStoryController::class, 'unfeature']);
        });

        // Public Gallery
        Route::prefix('admin/gallery')->group(function (): void {
            Route::get('/categories', [GalleryAlbumController::class, 'categories']);
            Route::post('/categories', [GalleryAlbumController::class, 'storeCategory']);
            Route::put('/categories/{category}', [GalleryAlbumController::class, 'updateCategory'])->whereNumber('category');
            Route::delete('/categories/{category}', [GalleryAlbumController::class, 'destroyCategory'])->whereNumber('category');

            Route::get('/', [GalleryAlbumController::class, 'index']);
            Route::get('/{galleryAlbum}', [GalleryAlbumController::class, 'show'])->whereNumber('galleryAlbum');
            Route::post('/', [GalleryAlbumController::class, 'store']);
            Route::post('/{galleryAlbum}', [GalleryAlbumController::class, 'update'])->whereNumber('galleryAlbum');
            Route::put('/{galleryAlbum}', [GalleryAlbumController::class, 'update'])->whereNumber('galleryAlbum');
            Route::delete('/{galleryAlbum}', [GalleryAlbumController::class, 'destroy'])->whereNumber('galleryAlbum');
            Route::post('/{galleryAlbum}/photos', [GalleryAlbumController::class, 'addPhotos'])->whereNumber('galleryAlbum');
            Route::patch('/{galleryAlbum}/photos/reorder', [GalleryAlbumController::class, 'reorderPhotos'])->whereNumber('galleryAlbum');
            Route::patch('/{galleryAlbum}/photos/{photo}', [GalleryAlbumController::class, 'updatePhoto'])->whereNumber(['galleryAlbum', 'photo']);
            Route::delete('/{galleryAlbum}/photos/{photo}', [GalleryAlbumController::class, 'removePhoto'])->whereNumber(['galleryAlbum', 'photo']);
            Route::patch('/{galleryAlbum}/cover/{photo}', [GalleryAlbumController::class, 'setCover'])->whereNumber(['galleryAlbum', 'photo']);
            Route::patch('/{galleryAlbum}/feature', [GalleryAlbumController::class, 'feature'])->whereNumber('galleryAlbum');
            Route::delete('/{galleryAlbum}/feature', [GalleryAlbumController::class, 'unfeature'])->whereNumber('galleryAlbum');
        });

        // Public Identity & Photos
        Route::get('/admin/public-identity', [PublicIdentityController::class, 'index']);
        Route::put('/admin/public-identity', [PublicIdentityController::class, 'update']);
        Route::get('/admin/public-photos', [PublicPhotoSlotController::class, 'index']);
        Route::put('/admin/public-photos/{slot}', [PublicPhotoSlotController::class, 'update']);

        // Hero Slider Images
        Route::get('/admin/hero-slides', [HeroSlideController::class, 'index']);
        Route::post('/admin/hero-slides', [HeroSlideController::class, 'store']);
        Route::patch('/admin/hero-slides/reorder', [HeroSlideController::class, 'reorder']);
        Route::post('/admin/hero-slides/{heroSlide}', [HeroSlideController::class, 'update'])->whereNumber('heroSlide');
        Route::patch('/admin/hero-slides/{heroSlide}', [HeroSlideController::class, 'update'])->whereNumber('heroSlide');
        Route::delete('/admin/hero-slides/{heroSlide}', [HeroSlideController::class, 'destroy'])->whereNumber('heroSlide');

        // Subjects
        Route::get('/admin/subjects/export-csv', [SubjectController::class, 'exportCsv']);
        Route::apiResource('/admin/subjects', SubjectController::class);

        // Teachers
        Route::get('/admin/teachers/export-csv', [TeacherController::class, 'exportCsv']);
        Route::apiResource('/admin/teachers', TeacherController::class);

        // Achievements
        Route::post('/admin/achievements/categories', [AchievementController::class, 'storeCategory']);
        Route::apiResource('/admin/achievements', AchievementController::class)->except(['show']);

        // Notices
        Route::prefix('admin/notices')->group(function (): void {
            Route::get('/', [NoticeController::class, 'index']);
            Route::post('/', [NoticeController::class, 'store']);
            Route::put('/{notice}', [NoticeController::class, 'update']);
            Route::delete('/{notice}', [NoticeController::class, 'destroy'])->middleware('can:notices.manage');
        });
    });

    // Users
    Route::prefix('admin/users')->group(function (): void {
        Route::middleware('can:users.view')->group(function (): void {
            Route::get('/', [UserController::class, 'index']);
            Route::get('/csv', [UserController::class, 'csv']);
        });
        Route::middleware('can:users.manage')->group(function (): void {
            Route::post('/', [UserController::class, 'store']);
            Route::put('/{user}', [UserController::class, 'update']);
            Route::post('/{user}/status', [UserController::class, 'toggleStatus']);
            Route::post('/{user}/reset-password', [UserController::class, 'resetPassword']);
            Route::post('/{user}/website', [UserController::class, 'toggleWebsite']);
        });
        Route::delete('/{user}', [UserController::class, 'destroy'])->middleware('can:users.delete');
    });

    // Settings & About
    Route::prefix('admin')->group(function (): void {
        Route::get('/settings', [SettingController::class, 'index'])->middleware('can:settings.view');
        Route::put('/settings', [SettingController::class, 'update'])->middleware('can:settings.manage');
        Route::get('/settings/marksheet', [SettingController::class, 'marksheet'])->middleware('can:settings.view');
        Route::put('/settings/marksheet', [SettingController::class, 'updateMarksheet'])->middleware('can:settings.manage');

        Route::prefix('settings/website')->middleware('can:public_homepage.manage')->group(function (): void {
            Route::get('/', [WebsiteSettingsController::class, 'index']);
            Route::put('/', [WebsiteSettingsController::class, 'update']);
            Route::post('/images', [WebsiteSettingsController::class, 'uploadImages']);
            Route::post('/images/action', [WebsiteSettingsController::class, 'imageAction']);
        });

        Route::get('/about', [AboutController::class, 'index'])->middleware('can:settings.manage');
    });
});
