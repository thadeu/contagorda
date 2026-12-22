# frozen_string_literal: true

require "rails_helper"

RSpec.describe "DELETE /api/v1/me", type: :request do
  let(:signed) { sign_in }
  let(:clowk) { instance_double(Clowk::SDK::Client) }

  before do
    allow(Rails).to receive(:cache).and_return(ActiveSupport::Cache::MemoryStore.new)
    allow(Clowk::SDK::Client).to receive(:new).and_return(clowk)
    allow(clowk).to receive(:delete).and_return(answer(200))
  end

  def answer(status)
    Clowk::Http::Response.new(status: status, body: "", body_parsed: {}, headers: {}, success: status < 300)
  end

  def fill(ledger, author)
    account = create(:account, ledger: ledger)
    category = create(:category, ledger: ledger)
    series = create(:recurring_series, ledger: ledger, account: account, category: category)

    create(:transaction, ledger: ledger, account: account, category: category, created_by: author, recurring_series: series)

    account.opening_balances.create!(month: Date.new(2026, 8, 1), cents: 100)
    create(:invite, ledger: ledger, created_by: author)
    ledger.month_clones.create!(source_month: Date.new(2026, 7, 1), target_month: Date.new(2026, 8, 1), created_by: author)
    IdempotencyKey.create!(ledger: ledger, key: "k", endpoint: "e", status: 201)
  end

  it "deletes the person and every row of a ledger that was only theirs" do
    fill(signed.ledger, signed.membership)

    delete "/api/v1/me", headers: signed.headers

    expect(response).to have_http_status(:no_content)

    left = [ User, Ledger, Ledger::Membership, Ledger::Account, Ledger::Category, Ledger::Transaction,
             Ledger::RecurringSeries, Ledger::OpeningBalance, Ledger::Invite, Ledger::MonthClone, IdempotencyKey ]

    expect(left.to_h { |model| [ model.name, model.count ] }.values).to all(be_zero)
  end

  it "proves who is asking to Clowk with the token of the person" do
    delete "/api/v1/me", headers: signed.headers

    token = signed.headers["Authorization"].delete_prefix("Bearer ")

    expect(clowk).to have_received(:delete).with("me", headers: { "X-Clowk-Access-Token" => token })
  end

  describe "with a ledger that other people are in" do
    let!(:newer) { create(:membership, ledger: signed.ledger, role: "member", created_at: 1.day.from_now) }
    let!(:older) { create(:membership, ledger: signed.ledger, role: "member", created_at: 1.hour.from_now) }

    it "keeps the ledger and its rows, and the oldest member becomes the owner" do
      fill(signed.ledger, signed.membership)

      delete "/api/v1/me", headers: signed.headers

      expect(signed.ledger.reload.memberships.owners).to contain_exactly(older)
      expect(newer.reload.role).to eq("member")
      expect(signed.ledger.transactions.sole.created_by_id).to be_nil
    end

    it "kills the links they made, which would be a way back in" do
      invite = create(:invite, ledger: signed.ledger, created_by: signed.membership)
      other = create(:invite, ledger: signed.ledger, created_by: older)

      delete "/api/v1/me", headers: signed.headers

      expect(invite.reload).not_to be_live
      expect(other.reload).to be_live
    end
  end

  it "leaves the owner alone when a plain member goes" do
    owner = create(:membership)
    create(:membership, ledger: owner.ledger, user: signed.user, role: "member")

    delete "/api/v1/me", headers: signed.headers

    expect(owner.ledger.memberships).to contain_exactly(owner)
  end

  it "touches nothing of anybody else" do
    stranger = create(:membership)
    fill(stranger.ledger, stranger)

    delete "/api/v1/me", headers: signed.headers

    expect(stranger.ledger.transactions.count).to eq(1)
    expect(User.all).to contain_exactly(stranger.user)
  end

  [ -> { answer(401) }, -> { raise Net::ReadTimeout } ].each_with_index do |outcome, index|
    it "undoes everything when Clowk does not delete the sign-in (#{index.zero? ? 'refused' : 'no answer'})" do
      fill(signed.ledger, signed.membership)
      allow(clowk).to receive(:delete) { instance_exec(&outcome) }

      delete "/api/v1/me", headers: signed.headers

      expect(response).to have_http_status(:bad_gateway)
      expect(json.dig(:error, :code)).to eq("identity_kept")
      expect(signed.ledger.reload.transactions.count).to eq(1)

      get "/api/v1/me", headers: signed.headers

      expect(response).to have_http_status(:ok)
    end
  end

  it "does not create the person again for a token that is still good" do
    delete "/api/v1/me", headers: signed.headers

    expect { get "/api/v1/ledgers", headers: signed.headers }.not_to change(User, :count)

    expect(response).to have_http_status(:unauthorized)
    expect(json.dig(:error, :code)).to eq("account_deleted")
  end
end
