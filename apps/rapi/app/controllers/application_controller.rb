class ApplicationController < ActionController::API
  include Clowk::Authenticable, ErrorEnvelope

  before_action :authenticate_clowk!

  rescue_from User::Deleted do
    render_error("account_deleted", "Esta conta foi excluída.", :unauthorized)
  end

  private
    # The local record the token's claims map to. `current_clowk` is the claims
    # themselves; everything in this app scopes off the record.
    def current_user
      @current_user ||= User.from_clowk!(current_clowk)
    end
end
