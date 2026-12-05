<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AuthenticatedSessionController extends Controller
{
    /**
     * Failed-login budgets. The email+IP pair blocks password guessing against
     * one account, the IP budget slows spraying across many accounts, and the
     * email budget slows attempts that rotate source IPs.
     */
    private const LOGIN_LIMITS = [
        'email_ip' => ['max' => 5, 'decay' => 60],
        'ip' => ['max' => 30, 'decay' => 60],
        'email' => ['max' => 20, 'decay' => 900],
    ];

    public function store(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $keys = $this->loginKeys(Str::lower(trim($credentials['email'])), (string) $request->ip());

        $retryAfter = $this->loginRetryAfter($keys);
        if ($retryAfter > 0) {
            return response()->json([
                'message' => "Too many login attempts. Please try again in {$retryAfter} seconds.",
            ], 429)->header('Retry-After', (string) $retryAfter);
        }

        $user = User::where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            $this->hitLoginLimits($keys);

            return response()->json([
                'message' => 'These credentials do not match our records.',
            ], 422);
        }

        if (! $user->isActive()) {
            $this->hitLoginLimits($keys);

            return response()->json([
                'message' => 'Your account is not active. Please contact an administrator.',
            ], 403);
        }

        // A successful login forgives failures tied to this account/IP pair
        // and to this email. The IP-only counter intentionally remains so a
        // single source cannot reset its spraying budget by finding a login.
        RateLimiter::clear($keys['email_ip']);
        RateLimiter::clear($keys['email']);

        $user->forceFill(['last_login_at' => now()])->save();
        $expiresAt = now()->addHours(24);
        $token = $user->createToken('angular-admin', ['*'], $expiresAt)->plainTextToken;

        return response()->json([
            'token' => $token,
            'expires_at' => $expiresAt->toIso8601String(),
            'user' => $this->formatUser($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $this->formatUser($request->user()),
        ]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json(['message' => 'Logged out.']);
    }

    /** @return array{email_ip: string, ip: string, email: string} */
    private function loginKeys(string $email, string $ip): array
    {
        return [
            'email_ip' => 'login:email-ip:'.$email.'|'.$ip,
            'ip' => 'login:ip:'.$ip,
            'email' => 'login:email:'.$email,
        ];
    }

    /** @param array{email_ip: string, ip: string, email: string} $keys */
    private function loginRetryAfter(array $keys): int
    {
        $retryAfter = 0;

        foreach (self::LOGIN_LIMITS as $name => $limit) {
            if (RateLimiter::tooManyAttempts($keys[$name], $limit['max'])) {
                $retryAfter = max($retryAfter, max(1, RateLimiter::availableIn($keys[$name])));
            }
        }

        return $retryAfter;
    }

    /** @param array{email_ip: string, ip: string, email: string} $keys */
    private function hitLoginLimits(array $keys): void
    {
        foreach (self::LOGIN_LIMITS as $name => $limit) {
            RateLimiter::hit($keys[$name], $limit['decay']);
        }
    }

    private function formatUser(User $user): array
    {
        $roles = method_exists($user, 'roleNames') ? $user->roleNames() : [];
        $roleLabel = $roles
            ? collect($roles)
                ->map(fn ($role) => config("permissions.role_labels.{$role}", ucfirst((string) $role)))
                ->join(', ')
            : 'Administrator';

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'roleLabel' => $roleLabel,
            'role' => $roles[0] ?? null,
            'teacherId' => $user->teacher()->value('id'),
            'sectionId' => $user->student()->value('section_id'),
            'avatarUrl' => method_exists($user, 'avatarUrl') ? $user->avatarUrl() : null,
        ];
    }
}
