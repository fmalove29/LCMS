class AccountUser {
  const AccountUser(this.id, this.email);
  final String id, email;
}

class ApplicationIdentity {
  const ApplicationIdentity(this.name, this.version);
  final String name, version;
}

class AccountFailure implements Exception {
  const AccountFailure(this.message);
  final String message;
}

abstract interface class AccountRepository {
  Future<ApplicationIdentity> loadIdentity();
  Future<AccountUser?> currentUser();
  Stream<AccountUser?> watchUser();
  Future<void> signIn(String email, String password);
  Future<void> signOut();
}
