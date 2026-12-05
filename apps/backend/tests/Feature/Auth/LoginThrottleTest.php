<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class LoginThrottleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();
    }

    public function test_email_and_ip_limit_returns_json_429_on_sixth_failure(): void
    {
        $user = User::factory()->create();

        for ($i = 0; $i < 5; $i++) {
            $this->attempt($user->email, 'wrong-password')->assertStatus(422);
        }

        $response = $this->attempt($user->email, 'wrong-password');

        $response->assertStatus(429)
            ->assertHeader('Retry-After')
            ->assertJsonStructure(['message']);
        $this->assertStringContainsString('Too many login attempts', (string) $response->json('message'));

        // Even the correct password is blocked while the lockout is active.
        $this->attempt($user->email, 'password')->assertStatus(429);
    }

    public function test_ip_only_limit_slows_attempts_across_many_emails(): void
    {
        // Six emails x five failures = 30 failures from one IP, without
        // exceeding the per-email+IP or per-email counters.
        for ($email = 1; $email <= 6; $email++) {
            for ($attempt = 0; $attempt < 5; $attempt++) {
                $this->attempt("spray{$email}@example.test", 'wrong-password', '203.0.113.10')
                    ->assertStatus(422);
            }
        }

        $this->attempt('another@example.test', 'wrong-password', '203.0.113.10')
            ->assertStatus(429)
            ->assertHeader('Retry-After');
    }

    public function test_email_only_limit_slows_attempts_from_changing_ips(): void
    {
        $email = 'target@example.test';

        for ($i = 1; $i <= 20; $i++) {
            $this->attempt($email, 'wrong-password', "10.0.{$i}.1")->assertStatus(422);
        }

        $this->attempt($email, 'wrong-password', '10.1.1.1')
            ->assertStatus(429)
            ->assertHeader('Retry-After');
    }

    public function test_success_clears_email_scoped_counters_but_keeps_ip_counter(): void
    {
        $user = User::factory()->create();
        $email = Str::lower($user->email);
        $emailIpKey = 'login:email-ip:'.$email.'|127.0.0.1';
        $emailKey = 'login:email:'.$email;
        $ipKey = 'login:ip:127.0.0.1';

        for ($i = 0; $i < 4; $i++) {
            $this->attempt($user->email, 'wrong-password')->assertStatus(422);
        }

        $this->assertSame(4, RateLimiter::attempts($emailIpKey));
        $this->assertSame(4, RateLimiter::attempts($emailKey));
        $this->assertSame(4, RateLimiter::attempts($ipKey));

        $this->attempt($user->email, 'password')->assertOk();

        $this->assertSame(0, RateLimiter::attempts($emailIpKey));
        $this->assertSame(0, RateLimiter::attempts($emailKey));
        $this->assertSame(4, RateLimiter::attempts($ipKey));
    }

    private function attempt(string $email, string $password, string $ip = '127.0.0.1'): TestResponse
    {
        return $this->withServerVariables(['REMOTE_ADDR' => $ip])
            ->postJson('/api/login', ['email' => $email, 'password' => $password]);
    }
}
