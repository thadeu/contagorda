# Closing an account, for good.
#
# What was only theirs goes with them. A ledger that other people are in stays:
# it is a set of books, and the others did not ask for it to end. If the person
# leaving owned it, the member who has been there the longest becomes the owner,
# because a ledger with no owner is one nobody can ever manage again. The rows
# they typed stay in it with no author, which the foreign keys do by themselves.
#
# The sign-in goes too, at Clowk. That call is the last thing in the
# transaction: a refusal there undoes everything here, so nobody ends up with an
# account that is half gone.
class User::Delete < ApplicationOperation
  # Clowk said no, or did not answer. Nothing was deleted.
  IdentityKept = Class.new(StandardError)

  def initialize(user:, access_token:)
    @user = user
    @access_token = access_token
  end

  def call
    kept = User.transaction do
      shared, own = ledgers.partition { |ledger| others_in(ledger).exists? }

      shared.each { |ledger| leave(ledger) }
      own.each { |ledger| erase(ledger) }

      @user.memberships.delete_all
      @user.delete

      delete_identity!

      # Before the commit, so there is no instant in which the row is gone and a
      # token that still verifies could make a new one.
      User.remember_deleted(@user.clowk_sub)

      shared
    end

    # The rows lost their author, and the cached ones still name it.
    kept.each { |ledger| Cache.bump(ledger, Ledger::Transaction) }
  end

  private
    # Locked, and always in the same order: somebody accepting an invite to one
    # of these waits until it is decided whether the ledger stays, and two
    # owners leaving at once can not each hand over to the other.
    def ledgers
      Ledger.where(id: @user.memberships.select(:ledger_id)).order(:id).lock.to_a
    end

    def others_in(ledger)
      ledger.memberships.where.not(user_id: @user.id)
    end

    def leave(ledger)
      membership = ledger.memberships.find_by!(user_id: @user.id)

      # A link they made and still hold would be a way back in.
      ledger.invites.live.where(created_by_id: membership.id).update_all(revoked_at: Time.current)

      return unless membership.owner?

      others_in(ledger).order(:created_at, :id).first!.update!(role: "owner")
    end

    # In the order the foreign keys ask for, and without loading a row: a ledger
    # holds years of transactions, and `destroy` would read each one first.
    def erase(ledger)
      ledger.transactions.delete_all(:delete_all)
      ledger.recurring_series.delete_all(:delete_all)

      Ledger::OpeningBalance.where(account_id: ledger.accounts.select(:id)).delete_all

      ledger.accounts.delete_all(:delete_all)
      ledger.categories.delete_all(:delete_all)
      ledger.month_clones.delete_all(:delete_all)
      ledger.invites.delete_all(:delete_all)

      IdempotencyKey.where(ledger_id: ledger.id).delete_all

      ledger.memberships.delete_all(:delete_all)
      ledger.delete
    end

    # The person's own token is the proof, so this needs no secret key.
    def delete_identity!
      response = Clowk::SDK::Client.new(secret_key: nil).delete(
        "me", headers: { "X-Clowk-Access-Token" => @access_token }
      )

      return if response.success?

      raise IdentityKept, "Clowk answered #{response.status}"
    rescue IdentityKept
      raise
    rescue StandardError => error
      raise IdentityKept, "#{error.class}: #{error.message}"
    end
end
