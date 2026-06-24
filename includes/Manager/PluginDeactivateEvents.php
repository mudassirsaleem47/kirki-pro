<?php
/**
 * Plugin deactive events handler
 *
 * @package kirki
 */

namespace Kirki\Manager;

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

use Kirki\HelperFunctions;


/**
 * Do some task during plugin deactivation
 */
class PluginDeactivateEvents {


	/**
	 * Initilize the class
	 *
	 * @return void
	 */
	public function __construct() {
		/* PRO_START */
		$this->store_log();
		/* PRO_END */
		// Flush rewrite rules on deactivation
		flush_rewrite_rules( true );
	}

	/* PRO_START */
	/**
	 * Stores the log.
	 *
	 * @return void
	 */
	private function store_log() {
		$site_url = get_site_url();

		HelperFunctions::http_get( KIRKI_CORE_PLUGIN_URL . '?log_data=activity&event=deactivate&version=' . KIRKI_VERSION . '&domain=' . $site_url );
	}
	/* PRO_END */

}
