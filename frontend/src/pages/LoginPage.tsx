import { KAKAO_LOGIN_URL } from '@/features/auth/api';

/** 카카오 로그인 / 비회원(닉네임) 로그인. 실제 연결은 3단계(인증)에서 한다. */
export function LoginPage() {
  return (
    <section className="mx-auto mt-16 max-w-sm space-y-8 text-center">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Cakegame</h1>
        <p className="text-cocoa/70">밀가루에서 시작해 2단케이크까지 완성해 보세요.</p>
      </div>

      <a
        href={KAKAO_LOGIN_URL}
        className="block w-full rounded-xl bg-[#FEE500] py-3 font-semibold text-black/85"
      >
        카카오로 시작하기
      </a>

      <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
        <input
          name="nickname"
          placeholder="닉네임 (2~12자)"
          minLength={2}
          maxLength={12}
          className="w-full rounded-xl border border-dough bg-white px-4 py-3"
        />
        <button
          type="submit"
          disabled
          className="w-full rounded-xl bg-cocoa py-3 font-semibold text-cream disabled:opacity-50"
        >
          비회원으로 시작하기
        </button>
      </form>
    </section>
  );
}
